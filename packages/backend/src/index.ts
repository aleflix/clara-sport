import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Permetti richieste senza origine (come app mobile o curl) o che corrispondono a l45.ai
    if (!origin || origin.includes('l45.ai') || origin.includes('localhost')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Routes
import authRouter from './routes/auth'
import organizationsRouter from './routes/organizations'
import seasonsRouter from './routes/seasons'
import athletesRouter from './routes/athletes'
import staffRouter from './routes/staff'
import groupsRouter from './routes/groups'
import eventsRouter from './routes/events'
import attendancesRouter from './routes/attendances'
import enrollFormsRouter from './routes/enrollForms'
import consentsRouter from './routes/consents'
import transactionsRouter from './routes/transactions'
import invoicesRouter from './routes/invoices'
import receiptsRouter from './routes/receipts'
import partnersRouter from './routes/partners'
import walletsRouter from './routes/wallets'
import priceListRouter from './routes/priceList'
import documentsRouter from './routes/documents'
import postsRouter from './routes/posts'
import appAccountsRouter from './routes/appAccounts'
import membersRouter from './routes/members'
import volunteersRouter from './routes/volunteers'
import assembliesRouter from './routes/assemblies'
import reportsRouter from './routes/reports'
import dashboardRouter from './routes/dashboard'
import forecastRevenuesRouter from './routes/forecastRevenues'
import forecastExpensesRouter from './routes/forecastExpenses'
import bankTransfersRouter from './routes/bankTransfers'
import reasonsRouter from './routes/reasons'
import categoriesRouter from './routes/categories'
import compensationsRouter from './routes/compensations'
import consentTypesRouter from './routes/consentTypes'

app.use('/api/auth', authRouter)
app.use('/api/organizations', organizationsRouter)
app.use('/api/seasons', seasonsRouter)
app.use('/api/athletes', athletesRouter)
app.use('/api/staff', staffRouter)
app.use('/api/groups', groupsRouter)
app.use('/api/events', eventsRouter)
app.use('/api/attendances', attendancesRouter)
app.use('/api/enroll-forms', enrollFormsRouter)
app.use('/api/consents', consentsRouter)
app.use('/api/transactions', transactionsRouter)
app.use('/api/invoices', invoicesRouter)
app.use('/api/receipts', receiptsRouter)
app.use('/api/partners', partnersRouter)
app.use('/api/wallets', walletsRouter)
app.use('/api/price-list', priceListRouter)
app.use('/api/documents', documentsRouter)
app.use('/api/posts', postsRouter)
app.use('/api/app-accounts', appAccountsRouter)
app.use('/api/members', membersRouter)
app.use('/api/volunteers', volunteersRouter)
app.use('/api/assemblies', assembliesRouter)
app.use('/api/reports', reportsRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/forecast-revenues', forecastRevenuesRouter)
app.use('/api/forecast-expenses', forecastExpensesRouter)
app.use('/api/bank-transfers', bankTransfersRouter)
app.use('/api/reasons', reasonsRouter)
app.use('/api/categories', categoriesRouter)
app.use('/api/compensations', compensationsRouter)
app.use('/api/consent-types', consentTypesRouter)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Internal Server Error', message: err.message })
})

app.listen(PORT, () => {
  console.log(`🚀 Golee Portal API running on http://localhost:${PORT}/api`)
})

export default app
