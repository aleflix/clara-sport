import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const orgId = req.user!.organizationId
    const { stagione, athleteId, groupId } = req.query

    // Trova la stagione per nome (es. "2025/2026")
    let seasonId: string | undefined
    if (stagione) {
      const season = await prisma.season.findFirst({
        where: { organizationId: orgId, nome: stagione as string },
      })
      seasonId = season?.id
    }

    // Trova gli atleti dell'organizzazione filtrati per stagione/gruppo
    const athleteWhere: any = { organizationId: orgId, isArchived: false }
    if (seasonId) {
      athleteWhere.groupSeasons = { some: { seasonId } }
    }
    if (athleteId) athleteWhere.id = athleteId as string
    if (groupId) {
      athleteWhere.groupSeasons = {
        some: {
          groupId: groupId as string,
          ...(seasonId ? { seasonId } : {}),
        },
      }
    }

    const athletes = await prisma.athlete.findMany({
      where: athleteWhere,
      include: {
        consents: true,
        groupSeasons: {
          where: seasonId ? { seasonId } : undefined,
          include: { group: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: [{ cognome: 'asc' }, { nome: 'asc' }],
    })

    // Trasforma in struttura aggregata per atleta
    const rows = athletes.map(athlete => {
      const gruppo = athlete.groupSeasons[0]?.group?.nome ?? ''

      // Mappa tipo → stato
      const consentMap: Record<string, string> = {}
      for (const c of athlete.consents) {
        consentMap[c.tipo] = c.accettato ? 'ACCETTATO' : 'RIFIUTATO'
      }

      // Defaulta tutti i tipi non presenti a IN_ATTESA
      const DEFAULT_TYPES = [
        'liberatoria_foto', 'privacy_gdpr', 'marketing', 'salute',
        'codice_comportamento', 'policy_figc', 'mog', 'codice_condotta',
      ]
      for (const tipo of DEFAULT_TYPES) {
        if (!(tipo in consentMap)) consentMap[tipo] = 'IN_ATTESA'
      }

      return {
        id: athlete.id,
        atleta_id: athlete.id,
        atleta_nome: athlete.nome,
        atleta_cognome: athlete.cognome,
        gruppo,
        gruppoId: athlete.groupSeasons[0]?.groupId ?? '',
        ...consentMap,
      }
    })

    res.json(rows)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.consent.findUnique({ where: { id: req.params.id }, include: { athlete: true } })
    if (!item) return res.status(404).json({ error: 'Non trovato' })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.consent.create({ data: req.body })
    res.status(201).json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.consent.update({ where: { id: req.params.id }, data: req.body })
    res.json(item)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.consent.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
