import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { stato, ruolo, groupId } = req.query

    const where: any = { athlete: { organizationId: orgId } }
    if (stato) where.stato = stato as string
    if (ruolo) where.ruolo = ruolo as string
    if (groupId) where.athlete.groupSeasons = { some: { groupId: groupId as string } }

    const items = await prisma.appAccount.findMany({ where, include: { athlete: true } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.appAccount.findUnique({ where: { id: req.params.id }, include: { athlete: true } })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.appAccount.create({ data: req.body })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/:id/invite', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.appAccount.update({
      where: { id: req.params.id },
      data: { stato: 'INVITATO', inviatoIl: new Date() },
    })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.appAccount.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.appAccount.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
