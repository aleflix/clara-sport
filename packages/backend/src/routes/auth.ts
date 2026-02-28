import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { verifyToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// POST /login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return res.status(401).json({ error: 'Credenziali non valide' })

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) return res.status(401).json({ error: 'Credenziali non valide' })

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, organizationId: user.organizationId },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    )

    res.json({ token, user: { id: user.id, email: user.email, role: user.role, organizationId: user.organizationId } })
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

// POST /register
router.post('/register', async (req, res) => {
  try {
    const { email, password, ragioneSociale } = req.body
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return res.status(400).json({ error: 'Email già registrata' })

    const hashed = await bcrypt.hash(password, 10)

    const organization = await prisma.organization.create({
      data: { ragioneSociale: ragioneSociale || 'La mia società' },
    })

    const user = await prisma.user.create({
      data: { email, password: hashed, organizationId: organization.id },
    })

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, organizationId: user.organizationId },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    )

    res.status(201).json({ token, user: { id: user.id, email: user.email, role: user.role, organizationId: user.organizationId } })
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

// GET /me
router.get('/me', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, role: true, organizationId: true, createdAt: true },
    })
    if (!user) return res.status(404).json({ error: 'Utente non trovato' })
    res.json(user)
  } catch (error) {
    res.status(500).json({ error: 'Errore interno' })
  }
})

export default router
