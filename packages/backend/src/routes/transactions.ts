import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { tipo, causale, metodoPagamento, from, to } = req.query

    const where: any = { organizationId: orgId }

    if (tipo) where.tipo = tipo as string
    if (causale) where.causale = { contains: causale as string, mode: 'insensitive' }
    if (metodoPagamento) where.metodoPagamento = metodoPagamento as string

    if (from || to) {
      where.data = {}
      if (from) where.data.gte = new Date(from as string)
      if (to) where.data.lte = new Date(to as string)
    }

    const items = await prisma.transaction.findMany({ where, orderBy: { data: 'desc' }, include: { wallet: true, athlete: true } })
    res.json(items)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/summary', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const [entrate, uscite] = await Promise.all([
      prisma.transaction.aggregate({ where: { organizationId: orgId, tipo: 'ENTRATA' }, _sum: { importo: true } }),
      prisma.transaction.aggregate({ where: { organizationId: orgId, tipo: 'USCITA' }, _sum: { importo: true } }),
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

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.transaction.findUnique({ where: { id: req.params.id }, include: { wallet: true, athlete: true } })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.transaction.create({ data: { ...req.body, organizationId: req.user!.organizationId } })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.transaction.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.transaction.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
