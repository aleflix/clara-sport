import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { eventId, athleteId } = req.query

    const where: any = { event: { organizationId: orgId } }
    if (eventId) where.eventId = eventId as string
    if (athleteId) where.athleteId = athleteId as string

    const items = await prisma.attendance.findMany({ where, include: { athlete: true, event: true } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/event/:eventId', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const items = await prisma.attendance.findMany({
      where: { eventId: req.params.eventId },
      include: { athlete: true },
    })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.attendance.findUnique({ where: { id: req.params.id }, include: { athlete: true, event: true } })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.attendance.create({ data: req.body })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/bulk', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { eventId, attendances } = req.body
    const results = await Promise.all(
      attendances.map((a: any) =>
        prisma.attendance.upsert({
          where: { athleteId_eventId: { athleteId: a.athleteId, eventId } },
          update: { stato: a.stato, note: a.note },
          create: { athleteId: a.athleteId, eventId, stato: a.stato, note: a.note },
        })
      )
    )
    res.status(201).json(results)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.attendance.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.attendance.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
