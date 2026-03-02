import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import AppLayout from './layout/AppLayout'

// Lazy loading pages
const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const QuickActions = lazy(() => import('./pages/QuickActions'))
const Marketplace = lazy(() => import('./pages/Marketplace'))

// Club
const ClubGeneral = lazy(() => import('./pages/club/General'))
const ClubBillingInfo = lazy(() => import('./pages/club/BillingInfo'))
const ClubContacts = lazy(() => import('./pages/club/Contacts'))
const ClubFederations = lazy(() => import('./pages/club/Federations'))
const ClubDocuments = lazy(() => import('./pages/club/ClubDocuments'))
const ClubSignature = lazy(() => import('./pages/club/Signature'))
const ClubSponsors = lazy(() => import('./pages/club/Sponsors'))
const ClubSocial = lazy(() => import('./pages/club/Social'))

// Calendar
const CalendarEvents = lazy(() => import('./pages/calendar/Events'))
const CalendarAttendance = lazy(() => import('./pages/calendar/Attendance'))

// App
const AppManagement = lazy(() => import('./pages/app/AppManagement'))

// Communications
const Feed = lazy(() => import('./pages/communications/Feed'))
const Messages = lazy(() => import('./pages/communications/Messages'))

// Members/Volunteers
const Members = lazy(() => import('./pages/members-volunteers/Members'))
const Volunteers = lazy(() => import('./pages/members-volunteers/Volunteers'))
const Assemblies = lazy(() => import('./pages/members-volunteers/Assemblies'))

// Website
const WebSettings = lazy(() => import('./pages/website/WebSettings'))
const WebNews = lazy(() => import('./pages/website/News'))
const WebDocuments = lazy(() => import('./pages/website/WebDocuments'))
const SocialHistory = lazy(() => import('./pages/website/SocialHistory'))

// Tesserati
const Groups = lazy(() => import('./pages/groups/Groups'))
const Athletes = lazy(() => import('./pages/athletes/Athletes'))
const AthleteDetail = lazy(() => import('./pages/athletes/AthleteDetail'))
const Managerial = lazy(() => import('./pages/staff/Managerial'))
const Technical = lazy(() => import('./pages/staff/Technical'))
const EnrollForms = lazy(() => import('./pages/enrolls/EnrollForms'))
const Consents = lazy(() => import('./pages/consents/Consents'))
const ArchiveAthletes = lazy(() => import('./pages/archive/ArchiveAthletes'))
const ArchiveTechnical = lazy(() => import('./pages/archive/ArchiveTechnical'))
const ArchiveManagerial = lazy(() => import('./pages/archive/ArchiveManagerial'))
const GenerateDocuments = lazy(() => import('./pages/documents/GenerateDocuments'))

// Financial
const Tariffs = lazy(() => import('./pages/financial/price-list/Tariffs'))
const Packages = lazy(() => import('./pages/financial/price-list/Packages'))
const Discounts = lazy(() => import('./pages/financial/price-list/Discounts'))
const Partners = lazy(() => import('./pages/financial/Partners'))
const Transactions = lazy(() => import('./pages/financial/movements/Transactions'))
const ForecastRevenues = lazy(() => import('./pages/financial/movements/ForecastRevenues'))
const ForecastExpenses = lazy(() => import('./pages/financial/movements/ForecastExpenses'))
const BankTransfers = lazy(() => import('./pages/financial/movements/BankTransfers'))
const Wallets = lazy(() => import('./pages/financial/settings/Wallets'))
const Reasons = lazy(() => import('./pages/financial/settings/Reasons'))
const Categories = lazy(() => import('./pages/financial/settings/Categories'))
const ReceiptsRevenues = lazy(() => import('./pages/financial/documents/ReceiptsRevenues'))
const ReceiptsExpenses = lazy(() => import('./pages/financial/documents/ReceiptsExpenses'))
const InvoicesOutgoing = lazy(() => import('./pages/financial/documents/InvoicesOutgoing'))
const InvoicesIncoming = lazy(() => import('./pages/financial/documents/InvoicesIncoming'))
const Compensations = lazy(() => import('./pages/financial/documents/Compensations'))
const Balance = lazy(() => import('./pages/financial/report/Balance'))
const Prints = lazy(() => import('./pages/financial/report/Prints'))

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#204798]" /></div>
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#204798]" />
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="quick-actions" element={<QuickActions />} />
          <Route path="marketplace" element={<Marketplace />} />

          {/* Club */}
          <Route path="organization/edit/general" element={<ClubGeneral />} />
          <Route path="organization/edit/billing-info" element={<ClubBillingInfo />} />
          <Route path="organization/edit/contacts" element={<ClubContacts />} />
          <Route path="organization/edit/federations" element={<ClubFederations />} />
          <Route path="organization/edit/documents" element={<ClubDocuments />} />
          <Route path="organization/edit/signature" element={<ClubSignature />} />
          <Route path="organization/edit/sponsors" element={<ClubSponsors />} />
          <Route path="organization/edit/social" element={<ClubSocial />} />

          {/* Calendar */}
          <Route path="calendar/events" element={<CalendarEvents />} />
          <Route path="calendar/attendance" element={<CalendarAttendance />} />

          {/* App */}
          <Route path="app" element={<AppManagement />} />

          {/* Communications */}
          <Route path="communications/feed" element={<Feed />} />
          <Route path="communications/messages" element={<Messages />} />

          {/* Members/Volunteers */}
          <Route path="members-volunteers/members" element={<Members />} />
          <Route path="members-volunteers/volunteers" element={<Volunteers />} />
          <Route path="members-volunteers/assemblies" element={<Assemblies />} />

          {/* Website */}
          <Route path="website/settings" element={<WebSettings />} />
          <Route path="website/news" element={<WebNews />} />
          <Route path="website/documents" element={<WebDocuments />} />
          <Route path="website/social" element={<SocialHistory />} />

          {/* Tesserati */}
          <Route path="groups" element={<Groups />} />
          <Route path="athletes" element={<Athletes />} />
          <Route path="athletes/:id" element={<AthleteDetail />} />
          <Route path="staff/managerial" element={<Managerial />} />
          <Route path="staff/technical" element={<Technical />} />
          <Route path="enrolls/forms" element={<EnrollForms />} />
          <Route path="consents" element={<Consents />} />
          <Route path="archive/athletes" element={<ArchiveAthletes />} />
          <Route path="archive/technical" element={<ArchiveTechnical />} />
          <Route path="archive/managerial" element={<ArchiveManagerial />} />
          <Route path="documents" element={<GenerateDocuments />} />

          {/* Financial */}
          <Route path="financial/groups" element={<Tariffs />} />
          <Route path="financial/products" element={<Packages />} />
          <Route path="financial/discounts" element={<Discounts />} />
          <Route path="financial/partners" element={<Partners />} />
          <Route path="financial/movements/transactions" element={<Transactions />} />
          <Route path="financial/movements/forecast-revenues" element={<ForecastRevenues />} />
          <Route path="financial/movements/forecast-expenses" element={<ForecastExpenses />} />
          <Route path="financial/movements/bank-transfers" element={<BankTransfers />} />
          <Route path="financial/settings/wallets" element={<Wallets />} />
          <Route path="financial/settings/reasons" element={<Reasons />} />
          <Route path="financial/settings/categories" element={<Categories />} />
          <Route path="financial/documents/receipts-revenues" element={<ReceiptsRevenues />} />
          <Route path="financial/documents/receipts-expenses" element={<ReceiptsExpenses />} />
          <Route path="financial/documents/invoices-outgoing" element={<InvoicesOutgoing />} />
          <Route path="financial/documents/invoices-incoming" element={<InvoicesIncoming />} />
          <Route path="financial/documents/compensations" element={<Compensations />} />
          <Route path="financial/report/balance" element={<Balance />} />
          <Route path="financial/report/prints" element={<Prints />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  )
}
