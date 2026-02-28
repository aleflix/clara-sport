import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { walletId, from, to } = req.query

    const where: any = { organizationId: orgId }
    if (walletId) {
      where.OR = [
        { walletFromId: walletId as string },
        { walletToId: walletId as string },
      ]
    }
    if (from || to) {
      where.date = {}
      if (from) where.date.gte = new Date(from as string)
      if (to) where.date.lte = new Date(to as string)
    }

    const items = await prisma.bankTransfer.findMany({ where, include: { walletFrom: true, walletTo: true }, orderBy: { date: 'desc' } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.bankTransfer.findUnique({ where: { id: req.params.id }, include: { walletFrom: true, walletTo: true } })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.bankTransfer.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.bankTransfer.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
