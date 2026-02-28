import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// GET /me
router.get('/me', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const org = await prisma.organization.findUnique({ where: { id: req.user!.organizationId } })
    if (!org) return res.status(404).json({ error: 'Organizzazione non trovata' })
    res.json(org)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

// PUT /me
router.put('/me', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const org = await prisma.organization.update({
      where: { id: req.user!.organizationId },
      data: req.body,
    })
    res.json(org)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

// Federations CRUD
router.get('/federations', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const items = await prisma.federation.findMany({ where: { organizationId: req.user!.organizationId } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/federations', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.federation.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/federations/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.federation.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/federations/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.federation.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

// Sponsors CRUD
router.get('/sponsors', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const items = await prisma.sponsor.findMany({ where: { organizationId: req.user!.organizationId } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/sponsors', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.sponsor.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/sponsors/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.sponsor.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/sponsors/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.sponsor.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
