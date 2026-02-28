import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { from, to, groupId, tipo } = req.query

    const where: any = { organizationId: orgId }

    if (from || to) {
      where.dataOra = {}
      if (from) where.dataOra.gte = new Date(from as string)
      if (to) where.dataOra.lte = new Date(to as string)
    }

    if (groupId) where.groupId = groupId as string
    if (tipo) where.tipo = tipo as string

    const items = await prisma.event.findMany({ where, orderBy: { dataOra: 'asc' }, include: { group: true } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.event.findUnique({
      where: { id: req.params.id },
      include: { group: true, responsabile: true, attendances: { include: { athlete: true } } },
    })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.event.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.event.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.event.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
