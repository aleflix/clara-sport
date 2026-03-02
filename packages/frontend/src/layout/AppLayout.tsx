import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import clsx from 'clsx'
import {
  LayoutDashboard,
  Zap,
  ShoppingBag,
  Building2,
  Calendar,
  Smartphone,
  MessageSquare,
  Users,
  Globe,
  UsersRound,
  UserCheck,
  UserCog,
  ClipboardList,
  FileCheck,
  Archive,
  FileText,
  Tag,
  Handshake,
  ArrowLeftRight,
  Settings,
  Receipt,
  BarChart3,
  Search,
  Bell,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react'

interface NavItem {
  label: string
  path?: string
  icon: React.ReactNode
  children?: { label: string; path: string }[]
}

interface NavSection {
  title?: string
  items: NavItem[]
}

const navigation: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
      { label: 'Azioni rapide', path: '/quick-actions', icon: <Zap size={18} /> },
      { label: 'Marketplace', path: '/marketplace', icon: <ShoppingBag size={18} /> },
    ],
  },
  {
    title: 'La tua società',
    items: [
      {
        label: 'Club',
        icon: <Building2 size={18} />,
        children: [
          { label: 'Generale', path: '/organization/edit/general' },
          { label: 'Dati fatturazione', path: '/organization/edit/billing-info' },
          { label: 'Contatti', path: '/organization/edit/contacts' },
          { label: 'Federazioni', path: '/organization/edit/federations' },
          { label: 'Documenti', path: '/organization/edit/documents' },
          { label: 'Firma', path: '/organization/edit/signature' },
          { label: 'Sponsor', path: '/organization/edit/sponsors' },
          { label: 'Social', path: '/organization/edit/social' },
        ],
      },
      {
        label: 'Calendario',
        icon: <Calendar size={18} />,
        children: [
          { label: 'Eventi', path: '/calendar/events' },
          { label: 'Presenze', path: '/calendar/attendance' },
        ],
      },
      { label: 'App', path: '/app', icon: <Smartphone size={18} /> },
      {
        label: 'Comunicazioni',
        icon: <MessageSquare size={18} />,
        children: [
          { label: 'Feed', path: '/communications/feed' },
          { label: 'Messaggi', path: '/communications/messages' },
        ],
      },
      {
        label: 'Soci e volontari',
        icon: <Users size={18} />,
        children: [
          { label: 'Soci', path: '/members-volunteers/members' },
          { label: 'Volontari', path: '/members-volunteers/volunteers' },
          { label: 'Assemblee', path: '/members-volunteers/assemblies' },
        ],
      },
      {
        label: 'Sito web',
        icon: <Globe size={18} />,
        children: [
          { label: 'Impostazioni', path: '/website/settings' },
          { label: 'News', path: '/website/news' },
          { label: 'Documenti', path: '/website/documents' },
          { label: 'Social', path: '/website/social' },
        ],
      },
    ],
  },
  {
    title: 'I tuoi tesserati',
    items: [
      { label: 'Gruppi', path: '/groups', icon: <UsersRound size={18} /> },
      { label: 'Atleti', path: '/athletes', icon: <UserCheck size={18} /> },
      {
        label: 'Staff',
        icon: <UserCog size={18} />,
        children: [
          { label: 'Dirigenti', path: '/staff/managerial' },
          { label: 'Tecnici', path: '/staff/technical' },
        ],
      },
      { label: 'Iscrizioni', path: '/enrolls/forms', icon: <ClipboardList size={18} /> },
      { label: 'Raccolta consensi', path: '/consents', icon: <FileCheck size={18} /> },
      {
        label: 'Archivio',
        icon: <Archive size={18} />,
        children: [
          { label: 'Atleti', path: '/archive/athletes' },
          { label: 'Tecnici', path: '/archive/technical' },
          { label: 'Dirigenti', path: '/archive/managerial' },
        ],
      },
      { label: 'Genera documenti', path: '/documents', icon: <FileText size={18} /> },
    ],
  },
  {
    title: 'Contabilità',
    items: [
      {
        label: 'Listino prezzi',
        icon: <Tag size={18} />,
        children: [
          { label: 'Tariffe', path: '/financial/groups' },
          { label: 'Pacchetti', path: '/financial/products' },
          { label: 'Sconti', path: '/financial/discounts' },
        ],
      },
      { label: 'Fornitori e clienti', path: '/financial/partners', icon: <Handshake size={18} /> },
      {
        label: 'Movimenti',
        icon: <ArrowLeftRight size={18} />,
        children: [
          { label: 'Transazioni', path: '/financial/movements/transactions' },
          { label: 'Previsioni entrate', path: '/financial/movements/forecast-revenues' },
          { label: 'Previsioni uscite', path: '/financial/movements/forecast-expenses' },
          { label: 'Bonifici', path: '/financial/movements/bank-transfers' },
        ],
      },
      {
        label: 'Configurazione',
        icon: <Settings size={18} />,
        children: [
          { label: 'Portafogli', path: '/financial/settings/wallets' },
          { label: 'Causali', path: '/financial/settings/reasons' },
          { label: 'Categorie', path: '/financial/settings/categories' },
        ],
      },
      {
        label: 'Documenti',
        icon: <Receipt size={18} />,
        children: [
          { label: 'Ricevute entrate', path: '/financial/documents/receipts-revenues' },
          { label: 'Ricevute uscite', path: '/financial/documents/receipts-expenses' },
          { label: 'Fatture emesse', path: '/financial/documents/invoices-outgoing' },
          { label: 'Fatture ricevute', path: '/financial/documents/invoices-incoming' },
          { label: 'Compensi', path: '/financial/documents/compensations' },
        ],
      },
      {
        label: 'Report',
        icon: <BarChart3 size={18} />,
        children: [
          { label: 'Bilancio', path: '/financial/report/balance' },
          { label: 'Stampe', path: '/financial/report/prints' },
        ],
      },
    ],
  },
]

function SidebarItem({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const [open, setOpen] = useState(false)

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className="sidebar-link w-full justify-between"
          title={collapsed ? item.label : undefined}
        >
          <span className="flex items-center gap-3">
            {item.icon}
            {!collapsed && <span>{item.label}</span>}
          </span>
          {!collapsed && (open ? <ChevronDown size={14} /> : <ChevronRight size={14} />)}
        </button>
        {open && !collapsed && (
          <div className="ml-8 mt-0.5 space-y-0.5">
            {item.children.map(child => (
              <NavLink
                key={child.path}
                to={child.path}
                className={({ isActive }) => clsx('sidebar-link text-xs', isActive && 'active')}
              >
                {child.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <NavLink
      to={item.path!}
      className={({ isActive }) => clsx('sidebar-link', isActive && 'active')}
      title={collapsed ? item.label : undefined}
    >
      {item.icon}
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  )
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const sidebarContent = (
    <>
      {/* Logo + Season */}
      <div className="px-4 py-5 border-b border-white/10">
        <div className="flex items-center justify-between">
          <h1 className={clsx('font-bold text-white', sidebarCollapsed ? 'text-lg' : 'text-xl')}>
            {sidebarCollapsed ? 'C' : 'Clara Sport'}
          </h1>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:block text-white/60 hover:text-white"
          >
            <Menu size={18} />
          </button>
        </div>
        {!sidebarCollapsed && (
          <select className="mt-3 w-full bg-[#1a3c82] text-white text-sm rounded-lg px-2 py-1.5 border-0 focus:ring-2 focus:ring-[#F5333F]">
            <option>2025/26</option>
            <option>2024/25</option>
            <option>2023/24</option>
          </select>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {navigation.map((section, sIdx) => (
          <div key={sIdx}>
            {section.title && !sidebarCollapsed && (
              <div className="sidebar-section">{section.title}</div>
            )}
            {section.title && sidebarCollapsed && <div className="border-t border-white/10 my-2" />}
            {section.items.map((item, iIdx) => (
              <SidebarItem key={iIdx} item={item} collapsed={sidebarCollapsed} />
            ))}
          </div>
        ))}
      </nav>
    </>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-[#204798] transition-all duration-200 lg:static',
          sidebarCollapsed ? 'w-16' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {sidebarContent}
      </aside>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between h-14 px-4 bg-white border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden text-gray-500 hover:text-gray-700"
            >
              <Menu size={20} />
            </button>
            <div className="relative hidden sm:block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Cerca..."
                className="input pl-9 pr-14 w-64"
                onFocus={() => {}}
              />
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                ⌘K
              </kbd>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#F5333F] rounded-full" />
            </button>
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100"
              >
                <div className="w-8 h-8 rounded-full bg-[#204798] flex items-center justify-center text-white text-sm font-medium">
                  {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                </div>
                <ChevronDown size={14} className="text-gray-500 hidden sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                  <div className="px-3 py-2 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900 truncate">{user?.name || user?.email}</p>
                    <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      logout()
                      navigate('/login')
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#F5333F] hover:bg-[#F5333F]/5"
                  >
                    <LogOut size={14} />
                    Esci
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
