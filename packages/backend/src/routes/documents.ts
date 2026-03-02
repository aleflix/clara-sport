import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { athleteId, staffId, categoria } = req.query

    const where: any = {
      OR: [
        { athlete: { organizationId: orgId } },
        { staff: { organizationId: orgId } },
      ],
    }
    if (athleteId) where.athleteId = athleteId as string
    if (staffId) where.staffId = staffId as string
    if (categoria) where.categoria = categoria as string

    const items = await prisma.document.findMany({ where, include: { athlete: true, staff: true }, orderBy: { createdAt: 'desc' } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.document.findUnique({ where: { id: req.params.id }, include: { athlete: true, staff: true } })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.document.create({ data: req.body })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/generate', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { templateId, athleteIds, nome, categoria, note } = req.body
    const ids: string[] = Array.isArray(athleteIds) ? athleteIds : (athleteIds ? [athleteIds] : [])

    if (ids.length === 0) {
      const item = await prisma.document.create({
        data: { templateId, nome: nome || 'Documento generato', categoria },
      })
      return res.status(201).json([item])
    }

    const items = await prisma.$transaction(
      ids.map((athleteId: string) =>
        prisma.document.create({
          data: { templateId, athleteId, nome: nome || 'Documento generato', categoria },
          include: { athlete: true },
        })
      )
    )
    res.status(201).json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.document.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.document.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
