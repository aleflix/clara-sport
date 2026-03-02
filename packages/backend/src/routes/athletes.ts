import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { groupId, isArchived, search, annoNascita, seasonId, stagione, confermato } = req.query

    const where: any = { organizationId: orgId }

    if (isArchived !== undefined) {
      where.isArchived = isArchived === 'true'
    } else {
      where.isArchived = false
    }

    if (search) {
      where.OR = [
        { nome: { contains: search as string, mode: 'insensitive' } },
        { cognome: { contains: search as string, mode: 'insensitive' } },
      ]
    }

    if (annoNascita) {
      const year = parseInt(annoNascita as string)
      where.dataNascita = {
        gte: new Date(`${year}-01-01`),
        lt: new Date(`${year + 1}-01-01`),
      }
    }

    // Resolve season name → ID
    let resolvedSeasonId = seasonId as string | undefined
    if (stagione && !resolvedSeasonId) {
      const season = await prisma.season.findFirst({
        where: { organizationId: orgId, nome: stagione as string },
      })
      if (season) resolvedSeasonId = season.id
    }

    if (groupId || resolvedSeasonId || confermato !== undefined) {
      const gsFilter: any = {}
      if (groupId) gsFilter.groupId = groupId as string
      if (resolvedSeasonId) gsFilter.seasonId = resolvedSeasonId
      if (confermato !== undefined) gsFilter.confermato = confermato === 'true'
      where.groupSeasons = { some: gsFilter }
    }

    const groupSeasonsInclude: any = {
      include: { group: true },
    }
    if (resolvedSeasonId) groupSeasonsInclude.where = { seasonId: resolvedSeasonId }

    const items = await prisma.athlete.findMany({
      where,
      orderBy: { cognome: 'asc' },
      include: {
        groupSeasons: groupSeasonsInclude,
        appAccount: true,
      },
    })

    // Shape response: aggiunge campi snake_case + `gruppi` per compatibilità frontend
    const result = items.map(a => ({
      ...a,
      data_nascita: a.dataNascita,
      codice_fiscale: a.codiceFiscale,
      app_status: a.appAccount?.status ?? null,
      tessera_status: null,
      gruppi: a.groupSeasons.map((gs: any) => ({ id: gs.group.id, nome: gs.group.nome })),
    }))

    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.athlete.findUnique({
      where: { id: req.params.id },
      include: { groupSeasons: { include: { group: true, season: true } } },
    })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id/consents', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const consents = await prisma.consent.findMany({ where: { athleteId: req.params.id } })
    res.json(consents)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id/transactions', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const transactions = await prisma.transaction.findMany({ where: { athleteId: req.params.id } })
    res.json(transactions)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/export', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const items = await prisma.athlete.findMany({ where: { organizationId: orgId }, orderBy: { cognome: 'asc' } })
    const header = 'id,nome,cognome,dataNascita,codiceFiscale,email,telefono'
    const rows = items.map(a => `${a.id},${a.nome},${a.cognome},${a.dataNascita ? a.dataNascita.toISOString().split('T')[0] : ''},${a.codiceFiscale || ''},${a.email || ''},${a.telefono || ''}`)
    const csv = [header, ...rows].join('\n')
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="atleti.csv"')
    res.send(csv)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/import', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const athletes = req.body as any[]
    const created = await Promise.all(
      athletes.map(a => prisma.athlete.create({ data: { ...a, organizationId: orgId } }))
    )
    res.status(201).json(created)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/bulk', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { action, ids } = req.body as { action: string; ids: string[] }
    const orgId = req.user!.organizationId

    if (action === 'archive') {
      await prisma.athlete.updateMany({ where: { id: { in: ids }, organizationId: orgId }, data: { isArchived: true } })
    } else if (action === 'unarchive') {
      await prisma.athlete.updateMany({ where: { id: { in: ids }, organizationId: orgId }, data: { isArchived: false } })
    } else if (action === 'delete') {
      await prisma.athlete.deleteMany({ where: { id: { in: ids }, organizationId: orgId } })
    } else {
      return res.status(400).json({ error: 'Azione non valida' })
    }

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.athlete.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.athlete.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.athlete.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
