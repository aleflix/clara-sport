import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// GET /balance?from=&to=
router.get('/balance', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { from, to } = req.query

    const dateFilter: any = {}
    if (from) dateFilter.gte = new Date(from as string)
    if (to) dateFilter.lte = new Date(to as string)

    const where: any = { organizationId: orgId }
    if (from || to) where.data = dateFilter

    const [entrate, uscite] = await Promise.all([
      prisma.transaction.aggregate({ where: { ...where, tipo: 'ENTRATA' }, _sum: { importo: true } }),
      prisma.transaction.aggregate({ where: { ...where, tipo: 'USCITA' }, _sum: { importo: true } }),
    ])

    res.json({
      totaleEntrate: entrate._sum.importo || 0,
      totaleUscite: uscite._sum.importo || 0,
      saldo: (entrate._sum.importo || 0) - (uscite._sum.importo || 0),
    })
  } catch (error) {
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

export default router
