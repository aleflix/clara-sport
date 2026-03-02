import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// GET /
router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId

    const today = new Date()
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

    const [totalAthletes, totalGroups, entrate, uscite, events, daIncassareAgg, daPagareAgg] = await Promise.all([
      prisma.athlete.count({ where: { organizationId: orgId, isArchived: false } }),
      prisma.group.count({ where: { organizationId: orgId } }),
      prisma.transaction.aggregate({ where: { organizationId: orgId, tipo: 'ENTRATA' }, _sum: { importo: true } }),
      prisma.transaction.aggregate({ where: { organizationId: orgId, tipo: 'USCITA' }, _sum: { importo: true } }),
      prisma.event.findMany({ 
        where: { organizationId: orgId, dataOra: { gte: startOfDay } },
        take: 5,
        orderBy: { dataOra: 'asc' },
        select: { id: true, titolo: true, dataOra: true }
      }),
      prisma.forecastRevenue.aggregate({ where: { organizationId: orgId, status: { in: ['DA_PAGARE', 'PARZIALE'] } }, _sum: { amount: true } }),
      prisma.forecastExpense.aggregate({ where: { organizationId: orgId, status: { not: 'PAGATO' } }, _sum: { amount: true } }),
    ])

    res.json({
      totalAthletes,
      totalGroups,
      cashFlow: {
        totalCollected: entrate._sum.importo || 0,
        toCollect: daIncassareAgg._sum.amount || 0,
        totalPaid: uscite._sum.importo || 0,
        toPay: daPagareAgg._sum.amount || 0,
      },
      events: events.map(e => ({ id: e.id, title: e.titolo, date: e.dataOra.toISOString() })),
      medicalVisits: { expiring: 0, expired: 0, valid: 0 },
    })
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
