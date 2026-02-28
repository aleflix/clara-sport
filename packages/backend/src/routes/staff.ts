import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { type, search } = req.query

    const where: any = { organizationId: orgId }

    if (search) {
      where.OR = [
        { nome: { contains: search as string, mode: 'insensitive' } },
        { cognome: { contains: search as string, mode: 'insensitive' } },
      ]
    }

    if (type === 'DIRIGENTE') {
      where.ruolo = { in: ['PRESIDENTE', 'SEGRETARIO', 'TESORIERE', 'VICEPRESIDENTE', 'CONSIGLIERE', 'DIRIGENTE'] }
    } else if (type === 'TECNICO') {
      where.ruolo = { in: ['ALLENATORE', 'PREPARATORE', 'FISIOTERAPISTA', 'MEDICO'] }
    }

    const items = await prisma.staffMember.findMany({ where, orderBy: { cognome: 'asc' } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.staffMember.findUnique({
      where: { id: req.params.id },
      include: { groups: { include: { group: true } } },
    })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.staffMember.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.staffMember.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.staffMember.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
