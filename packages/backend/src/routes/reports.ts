import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'
import PDFDocument from 'pdfkit'

const router = Router()
const prisma = new PrismaClient()

// Formatta euro
const formatEuro = (v: number) => `€ ${v.toFixed(2).replace('.', ',')}`

// Formatta data italiana
const formatDate = (d: Date | string) => {
  const date = new Date(d)
  return date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// Genera HTML per la stampa
function buildHtml(titolo: string, orgName: string, dateFrom: string, dateTo: string, rows: any[], columns: {key: string; label: string; align?: string}[], totali?: {label: string; valore: number}[]): string {
  const colsHtml = columns.map(c => `<th style="text-align:${c.align||'left'};padding:6px 10px;border-bottom:2px solid #334155;">${c.label}</th>`).join('')
  const rowsHtml = rows.map((r, i) => {
    const cells = columns.map(c => {
      const val = r[c.key] ?? ''
      return `<td style="padding:5px 10px;text-align:${c.align||'left'};border-bottom:1px solid #e2e8f0;">${val}</td>`
    }).join('')
    return `<tr style="background:${i%2===0?'#fff':'#f8fafc'}">${cells}</tr>`
  }).join('')
  const totaliHtml = totali ? totali.map(t => `<tr><td colspan="${columns.length-1}" style="padding:6px 10px;font-weight:600;text-align:right;">${t.label}</td><td style="padding:6px 10px;font-weight:700;text-align:right;">${formatEuro(t.valore)}</td></tr>`).join('') : ''
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<title>${titolo}</title>
<style>
body{font-family:Arial,sans-serif;font-size:12px;color:#1e293b;margin:20px}
h1{font-size:18px;margin-bottom:4px}
.meta{color:#64748b;font-size:11px;margin-bottom:16px}
table{width:100%;border-collapse:collapse}
thead th{background:#1e3a5f;color:#fff;font-size:11px}
tfoot tr{background:#f1f5f9}
@media print{body{margin:0}button{display:none}}
</style>
</head>
<body>
<h1>${titolo}</h1>
<div class="meta">${orgName} &mdash; Periodo: ${formatDate(dateFrom)} &ndash; ${formatDate(dateTo)}</div>
<table>
<thead><tr>${colsHtml}</tr></thead>
<tbody>${rowsHtml}</tbody>
${totali ? `<tfoot>${totaliHtml}</tfoot>` : ''}
</table>
</body>
</html>`
}

// Recupera transazioni filtrate per org e periodo
async function fetchTransactions(orgId: string, dateFrom: string, dateTo: string, tipo?: string) {
  const where: any = { organizationId: orgId, data: { gte: new Date(dateFrom), lte: new Date(dateTo + 'T23:59:59') } }
  if (tipo) where.tipo = tipo
  return prisma.transaction.findMany({
    where,
    include: { athlete: { select: { nome: true, cognome: true } } },
    orderBy: { data: 'asc' },
  })
}

// GET /balance?from=&to=
router.get('/balance', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { from, to, dataFrom, dataTo } = req.query

    const finalFrom = (from || dataFrom) as string
    const finalTo = (to || dataTo) as string

    const dateFilter: any = {}
    if (finalFrom) dateFilter.gte = new Date(finalFrom)
    if (finalTo) dateFilter.lte = new Date(finalTo + 'T23:59:59')

    const where: any = { organizationId: orgId }
    if (finalFrom || finalTo) where.data = dateFilter

    // Tutte le transazioni per i grafici
    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { data: 'asc' }
    })

    const totaleIncassato = transactions.filter(t => t.tipo === 'ENTRATA').reduce((acc, t) => acc + t.importo, 0)
    const totalePagato = transactions.filter(t => t.tipo === 'USCITA').reduce((acc, t) => acc + t.importo, 0)

    // Entrate/Uscite per causale
    const entrateMap: Record<string, number> = {}
    const usciteMap: Record<string, number> = {}
    transactions.forEach(t => {
      if (t.tipo === 'ENTRATA') entrateMap[t.causale] = (entrateMap[t.causale] || 0) + t.importo
      else usciteMap[t.causale] = (usciteMap[t.causale] || 0) + t.importo
    })

    // Andamento mensile
    const monthlyMap: Record<string, { mese: string; entrate: number; uscite: number }> = {}
    transactions.forEach(t => {
      const d = new Date(t.data)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!monthlyMap[key]) {
        monthlyMap[key] = {
          mese: d.toLocaleDateString('it-IT', { month: 'short', year: '2-digit' }),
          entrate: 0,
          uscite: 0
        }
      }
      if (t.tipo === 'ENTRATA') monthlyMap[key].entrate += t.importo
      else monthlyMap[key].uscite += t.importo
    })

    res.json({
      totaleIncassato,
      totalePagato,
      bilancio: totaleIncassato - totalePagato,
      saldoCassa: totaleIncassato - totalePagato, // Per ora uguale al bilancio, estendibile
      entratePerCausale: Object.entries(entrateMap).map(([causale, importo]) => ({ causale, importo })),
      uscitePerCausale: Object.entries(usciteMap).map(([causale, importo]) => ({ causale, importo })),
      andamentoMensile: Object.values(monthlyMap)
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Errore interno' })
  }
})

// GET /cashflow - ultimi 12 mesi
router.get('/cashflow', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const now = new Date()
    const twelveMonthsAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1)

    const transactions = await prisma.transaction.findMany({
      where: { organizationId: orgId, data: { gte: twelveMonthsAgo } },
      orderBy: { data: 'asc' },
    })

    const monthlyData: Record<string, { entrate: number; uscite: number }> = {}

    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      monthlyData[key] = { entrate: 0, uscite: 0 }
    }

    for (const t of transactions) {
      const d = new Date(t.data)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (monthlyData[key]) {
        if (t.tipo === 'ENTRATA') monthlyData[key].entrate += t.importo
        else monthlyData[key].uscite += t.importo
      }
    }

    const cashflow = Object.entries(monthlyData).map(([mese, data]) => ({ mese, ...data }))
    res.json(cashflow)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

// GET /templates - lista template personalizzati (per ora vuoto, estendibile)
router.get('/templates', verifyToken, async (_req: AuthRequest, res: Response) => {
  res.json([])
})

// GET /print/:templateId - genera HTML per la stampa
router.get('/print/:templateId', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { templateId } = req.params
    const { dataFrom, dataTo } = req.query as { dataFrom: string; dataTo: string }
    const orgId = req.user!.organizationId

    if (!dataFrom || !dataTo) return res.status(400).json({ error: 'dataFrom e dataTo richiesti' })

    const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { ragioneSociale: true } })
    const orgName = org?.ragioneSociale || 'Organizzazione'

    let html = ''

    if (templateId === 'libro-cassa') {
      const txs = await fetchTransactions(orgId, dataFrom, dataTo, undefined)
      const contanti = txs.filter(t => t.metodoPagamento === 'CONTANTI')
      const columns = [
        { key: 'data', label: 'Data' },
        { key: 'causale', label: 'Causale' },
        { key: 'tipo', label: 'Tipo', align: 'center' },
        { key: 'importo', label: 'Importo', align: 'right' },
      ]
      const rows = contanti.map(t => ({
        data: formatDate(t.data),
        causale: t.causale,
        tipo: t.tipo,
        importo: formatEuro(t.importo),
      }))
      const totEnt = contanti.filter(t => t.tipo === 'ENTRATA').reduce((s, t) => s + t.importo, 0)
      const totUsc = contanti.filter(t => t.tipo === 'USCITA').reduce((s, t) => s + t.importo, 0)
      html = buildHtml('Libro Cassa', orgName, dataFrom, dataTo, rows, columns, [
        { label: 'Totale Entrate', valore: totEnt },
        { label: 'Totale Uscite', valore: totUsc },
        { label: 'Saldo', valore: totEnt - totUsc },
      ])
    } else if (templateId === 'registro-entrate') {
      const txs = await fetchTransactions(orgId, dataFrom, dataTo, 'ENTRATA')
      const columns = [
        { key: 'data', label: 'Data' },
        { key: 'causale', label: 'Causale' },
        { key: 'metodo', label: 'Metodo' },
        { key: 'atleta', label: 'Atleta' },
        { key: 'importo', label: 'Importo', align: 'right' },
      ]
      const rows = txs.map(t => ({
        data: formatDate(t.data),
        causale: t.causale,
        metodo: t.metodoPagamento,
        atleta: t.athlete ? `${t.athlete.nome} ${t.athlete.cognome}` : '-',
        importo: formatEuro(t.importo),
      }))
      const tot = txs.reduce((s, t) => s + t.importo, 0)
      html = buildHtml('Registro Entrate', orgName, dataFrom, dataTo, rows, columns, [{ label: 'Totale Entrate', valore: tot }])
    } else if (templateId === 'registro-uscite') {
      const txs = await fetchTransactions(orgId, dataFrom, dataTo, 'USCITA')
      const columns = [
        { key: 'data', label: 'Data' },
        { key: 'causale', label: 'Causale' },
        { key: 'metodo', label: 'Metodo' },
        { key: 'importo', label: 'Importo', align: 'right' },
      ]
      const rows = txs.map(t => ({
        data: formatDate(t.data),
        causale: t.causale,
        metodo: t.metodoPagamento,
        importo: formatEuro(t.importo),
      }))
      const tot = txs.reduce((s, t) => s + t.importo, 0)
      html = buildHtml('Registro Uscite', orgName, dataFrom, dataTo, rows, columns, [{ label: 'Totale Uscite', valore: tot }])
    } else if (templateId === 'bilancio-generale') {
      const txs = await fetchTransactions(orgId, dataFrom, dataTo)
      const totEnt = txs.filter(t => t.tipo === 'ENTRATA').reduce((s, t) => s + t.importo, 0)
      const totUsc = txs.filter(t => t.tipo === 'USCITA').reduce((s, t) => s + t.importo, 0)
      const columns = [
        { key: 'data', label: 'Data' },
        { key: 'causale', label: 'Causale' },
        { key: 'tipo', label: 'Tipo', align: 'center' },
        { key: 'metodo', label: 'Metodo' },
        { key: 'importo', label: 'Importo', align: 'right' },
      ]
      const rows = txs.map(t => ({
        data: formatDate(t.data),
        causale: t.causale,
        tipo: t.tipo,
        metodo: t.metodoPagamento,
        importo: formatEuro(t.importo),
      }))
      html = buildHtml('Bilancio Generale', orgName, dataFrom, dataTo, rows, columns, [
        { label: 'Totale Entrate', valore: totEnt },
        { label: 'Totale Uscite', valore: totUsc },
        { label: 'Saldo', valore: totEnt - totUsc },
      ])
    } else if (templateId === 'rendiconto') {
      const txs = await fetchTransactions(orgId, dataFrom, dataTo)
      const totEnt = txs.filter(t => t.tipo === 'ENTRATA').reduce((s, t) => s + t.importo, 0)
      const totUsc = txs.filter(t => t.tipo === 'USCITA').reduce((s, t) => s + t.importo, 0)
      // Raggruppa entrate per causale
      const entrateMap: Record<string, number> = {}
      const usciteMap: Record<string, number> = {}
      txs.forEach(t => {
        if (t.tipo === 'ENTRATA') entrateMap[t.causale] = (entrateMap[t.causale] || 0) + t.importo
        else usciteMap[t.causale] = (usciteMap[t.causale] || 0) + t.importo
      })
      const columns = [{ key: 'voce', label: 'Voce' }, { key: 'importo', label: 'Importo', align: 'right' }]
      const rows = [
        { voce: '--- ENTRATE ---', importo: '' },
        ...Object.entries(entrateMap).map(([k, v]) => ({ voce: k, importo: formatEuro(v) })),
        { voce: '--- USCITE ---', importo: '' },
        ...Object.entries(usciteMap).map(([k, v]) => ({ voce: k, importo: formatEuro(v) })),
      ]
      html = buildHtml('Rendiconto Finanziario', orgName, dataFrom, dataTo, rows, columns, [
        { label: 'Totale Entrate', valore: totEnt },
        { label: 'Totale Uscite', valore: totUsc },
        { label: 'Risultato di Esercizio', valore: totEnt - totUsc },
      ])
    } else {
      return res.status(404).json({ error: 'Template non trovato' })
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.send(html)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Errore nella generazione del report' })
  }
})

// Colonne per ogni template PDF
const PDF_COLUMNS: Record<string, { key: string; label: string; x: number; width: number; align?: 'left' | 'right' | 'center' }[]> = {
  'bilancio-generale': [
    { key: 'data',    label: 'Data',    x: 40,  width: 65 },
    { key: 'causale', label: 'Causale', x: 110, width: 205 },
    { key: 'tipo',    label: 'Tipo',    x: 320, width: 55,  align: 'center' },
    { key: 'metodo',  label: 'Metodo',  x: 380, width: 65 },
    { key: 'importo', label: 'Importo', x: 450, width: 105, align: 'right' },
  ],
  'libro-cassa': [
    { key: 'data',    label: 'Data',    x: 40,  width: 70 },
    { key: 'causale', label: 'Causale', x: 115, width: 280 },
    { key: 'tipo',    label: 'Tipo',    x: 400, width: 60,  align: 'center' },
    { key: 'importo', label: 'Importo', x: 465, width: 90,  align: 'right' },
  ],
  'registro-entrate': [
    { key: 'data',    label: 'Data',    x: 40,  width: 70 },
    { key: 'causale', label: 'Causale', x: 115, width: 185 },
    { key: 'metodo',  label: 'Metodo',  x: 305, width: 65 },
    { key: 'atleta',  label: 'Atleta',  x: 375, width: 100 },
    { key: 'importo', label: 'Importo', x: 480, width: 75,  align: 'right' },
  ],
  'registro-uscite': [
    { key: 'data',    label: 'Data',    x: 40,  width: 70 },
    { key: 'causale', label: 'Causale', x: 115, width: 255 },
    { key: 'metodo',  label: 'Metodo',  x: 375, width: 80 },
    { key: 'importo', label: 'Importo', x: 460, width: 95,  align: 'right' },
  ],
  'rendiconto': [
    { key: 'voce',    label: 'Voce',    x: 40,  width: 390 },
    { key: 'importo', label: 'Importo', x: 435, width: 120, align: 'right' },
  ],
}

// GET /print/:templateId/pdf - genera PDF
router.get('/print/:templateId/pdf', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { templateId } = req.params
    const { dataFrom, dataTo } = req.query as { dataFrom: string; dataTo: string }
    const orgId = req.user!.organizationId

    if (!dataFrom || !dataTo) return res.status(400).json({ error: 'dataFrom e dataTo richiesti' })

    const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { ragioneSociale: true } })
    const orgName = org?.ragioneSociale || 'Organizzazione'

    const templateNames: Record<string, string> = {
      'libro-cassa': 'Libro Cassa',
      'registro-entrate': 'Registro Entrate',
      'registro-uscite': 'Registro Uscite',
      'bilancio-generale': 'Bilancio Generale',
      'rendiconto': 'Rendiconto Finanziario',
    }

    if (!templateNames[templateId]) return res.status(404).json({ error: 'Template non trovato' })

    const titolo = templateNames[templateId]
    const tipoFilter = templateId === 'registro-entrate' ? 'ENTRATA' : templateId === 'registro-uscite' ? 'USCITA' : undefined
    const txs = await fetchTransactions(orgId, dataFrom, dataTo, tipoFilter)

    const contanti = templateId === 'libro-cassa' ? txs.filter(t => t.metodoPagamento === 'CONTANTI') : txs
    const totEnt = contanti.filter(t => t.tipo === 'ENTRATA').reduce((s, t) => s + t.importo, 0)
    const totUsc = contanti.filter(t => t.tipo === 'USCITA').reduce((s, t) => s + t.importo, 0)

    // Prepara le righe dati per il template selezionato
    let dataRows: Record<string, string>[] = []
    if (templateId === 'rendiconto') {
      const entrateMap: Record<string, number> = {}
      const usciteMap: Record<string, number> = {}
      contanti.forEach(t => {
        if (t.tipo === 'ENTRATA') entrateMap[t.causale] = (entrateMap[t.causale] || 0) + t.importo
        else usciteMap[t.causale] = (usciteMap[t.causale] || 0) + t.importo
      })
      dataRows = [
        { voce: '── ENTRATE ──', importo: '' },
        ...Object.entries(entrateMap).map(([k, v]) => ({ voce: k, importo: formatEuro(v) })),
        { voce: '── USCITE ──', importo: '' },
        ...Object.entries(usciteMap).map(([k, v]) => ({ voce: k, importo: formatEuro(v) })),
      ]
    } else {
      dataRows = contanti.map(t => ({
        data:    formatDate(t.data),
        causale: t.causale,
        tipo:    t.tipo,
        metodo:  t.metodoPagamento,
        atleta:  t.athlete ? `${t.athlete.nome} ${t.athlete.cognome}` : '-',
        importo: formatEuro(t.importo),
      }))
    }

    const columns = PDF_COLUMNS[templateId] ?? PDF_COLUMNS['bilancio-generale']
    const ROW_H   = 20
    const PAGE_W  = 555
    const MARGIN  = 40

    const doc = new PDFDocument({ margin: MARGIN, size: 'A4' })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="${templateId}-${dataFrom}-${dataTo}.pdf"`)
    doc.pipe(res)

    // ── Intestazione pagina ──────────────────────────────────
    doc.fontSize(20).font('Helvetica-Bold').fillColor('#1e293b')
      .text(titolo, MARGIN, MARGIN, { lineBreak: false })
    doc.fontSize(10).font('Helvetica').fillColor('#64748b')
      .text(`${orgName}  ·  Periodo: ${formatDate(dataFrom)} – ${formatDate(dataTo)}`,
            MARGIN, MARGIN + 28, { lineBreak: false })

    let curY = MARGIN + 52
    doc.moveTo(MARGIN, curY).lineTo(PAGE_W, curY).strokeColor('#1e3a5f').lineWidth(1.5).stroke()
    curY += 10

    // Helper: disegna una riga di celle
    const drawRow = (
      y: number,
      cells: Record<string, string>,
      opts: { bold?: boolean; bgColor?: string; textColor?: string; fontSize?: number }
    ) => {
      const { bold = false, bgColor, textColor = '#1e293b', fontSize = 8.5 } = opts
      if (bgColor) {
        doc.rect(MARGIN, y, PAGE_W - MARGIN, ROW_H).fill(bgColor)
      }
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(fontSize).fillColor(textColor)
      for (const col of columns) {
        const raw = cells[col.key] ?? ''
        // Tronca testo che supera la larghezza della colonna lasciando un po' di padding
        const maxChars = Math.floor(col.width / (fontSize * 0.52))
        const txt = raw.length > maxChars ? raw.substring(0, maxChars - 1) + '…' : raw
        doc.text(txt, col.x, y + 5, { width: col.width, align: col.align ?? 'left', lineBreak: false })
      }
    }

    // ── Intestazioni colonne ─────────────────────────────────
    doc.rect(MARGIN, curY, PAGE_W - MARGIN, ROW_H).fill('#1e3a5f')
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#ffffff')
    for (const col of columns) {
      doc.text(col.label, col.x, curY + 5, { width: col.width, align: col.align ?? 'left', lineBreak: false })
    }
    curY += ROW_H

    // Linea sotto intestazione
    doc.moveTo(MARGIN, curY).lineTo(PAGE_W, curY).strokeColor('#94a3b8').lineWidth(0.5).stroke()
    curY += 1

    // ── Righe dati ───────────────────────────────────────────
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i]

      // Nuova pagina se necessario
      if (curY + ROW_H > 800) {
        doc.addPage()
        curY = MARGIN
        // Ripeti intestazione colonne
        doc.rect(MARGIN, curY, PAGE_W - MARGIN, ROW_H).fill('#1e3a5f')
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#ffffff')
        for (const col of columns) {
          doc.text(col.label, col.x, curY + 5, { width: col.width, align: col.align ?? 'left', lineBreak: false })
        }
        curY += ROW_H + 1
      }

      const isSectionHeader = row.causale === undefined && row.voce?.startsWith('──')
      if (isSectionHeader) {
        drawRow(curY, row, { bold: true, bgColor: '#e2e8f0', textColor: '#475569', fontSize: 8 })
      } else {
        const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc'
        drawRow(curY, row, { bgColor: bg })
      }

      // Linea separatrice leggera
      doc.moveTo(MARGIN, curY + ROW_H).lineTo(PAGE_W, curY + ROW_H)
        .strokeColor('#e2e8f0').lineWidth(0.3).stroke()
      curY += ROW_H
    }

    // ── Totali ───────────────────────────────────────────────
    curY += 4
    doc.moveTo(MARGIN, curY).lineTo(PAGE_W, curY).strokeColor('#1e3a5f').lineWidth(1).stroke()
    curY += 8

    const totaliLines: { label: string; valore: string; bold?: boolean }[] = []
    if (templateId === 'registro-entrate') {
      totaliLines.push({ label: 'Totale Entrate', valore: formatEuro(totEnt) })
    } else if (templateId === 'registro-uscite') {
      totaliLines.push({ label: 'Totale Uscite', valore: formatEuro(totUsc) })
    } else {
      totaliLines.push(
        { label: 'Totale Entrate', valore: formatEuro(totEnt) },
        { label: 'Totale Uscite',  valore: formatEuro(totUsc) },
        { label: 'Saldo',          valore: formatEuro(totEnt - totUsc), bold: true },
      )
    }

    const labelX  = 340
    const valueX  = 450
    const valueW  = PAGE_W - valueX

    for (const line of totaliLines) {
      doc.font(line.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor('#1e293b')
      doc.text(line.label, labelX, curY, { width: valueX - labelX - 8, align: 'right', lineBreak: false })
      doc.font('Helvetica-Bold').fontSize(9)
        .text(line.valore, valueX, curY, { width: valueW, align: 'right', lineBreak: false })
      curY += 16
    }

    doc.end()
  } catch (error) {
    console.error(error)
    if (!res.headersSent) res.status(500).json({ error: 'Errore nella generazione del PDF' })
  }
})

export default router
