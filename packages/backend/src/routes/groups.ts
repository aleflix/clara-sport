import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { seasonId, stagione, search } = req.query

    const where: any = { organizationId: orgId }

    // Resolve season name → ID
    let resolvedSeasonId = seasonId as string | undefined
    if (stagione && !resolvedSeasonId) {
      const season = await prisma.season.findFirst({
        where: { organizationId: orgId, nome: stagione as string },
      })
      if (season) resolvedSeasonId = season.id
    }
    if (resolvedSeasonId) where.seasonId = resolvedSeasonId

    if (search) {
      where.nome = { contains: search as string, mode: 'insensitive' }
    }

    const items = await prisma.group.findMany({
      where,
      include: {
        season: true,
        _count: {
          select: {
            athleteSeasons: true,
            staffAssignments: true,
          },
        },
      },
      orderBy: { nome: 'asc' },
    })

    const result = items.map(g => ({
      ...g,
      atleti_count: g._count.athleteSeasons,
      tecnici_count: g._count.staffAssignments,
      dirigenti_count: 0,
      stagione: g.season?.nome ?? '',
    }))

    res.json(result)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.group.findUnique({
      where: { id: req.params.id },
      include: { season: true, staffAssignments: { include: { staff: true } } },
    })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id/athletes', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const athleteSeasons = await prisma.athleteGroupSeason.findMany({
      where: { groupId: req.params.id },
      include: { athlete: true, season: true },
    })
    res.json(athleteSeasons)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.group.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.group.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.group.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
