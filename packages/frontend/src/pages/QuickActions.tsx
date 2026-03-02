import { useNavigate } from 'react-router-dom'
import {
  Upload,
  ClipboardList,
  Stethoscope,
  Star,
  FileText,
  CreditCard,
  Printer,
  Receipt,
  BarChart3,
  UserPlus,
  Users,
  Calendar,
  MessageSquare,
  HelpCircle,
  PlayCircle,
  ExternalLink,
} from 'lucide-react'

interface ActionCard {
  icon: React.ReactNode
  title: string
  description: string
  path: string
}

interface ActionGroup {
  title: string
  cards: ActionCard[]
}

const actionGroups: ActionGroup[] = [
  {
    title: 'Area Anagrafica',
    cards: [
      { icon: <Upload size={20} />, title: 'Importa dati', description: 'Importa atleti e dati da file', path: '/athletes' },
      { icon: <ClipboardList size={20} />, title: 'Gestisci iscrizioni', description: 'Gestisci moduli e iscrizioni attive', path: '/enrolls/forms' },
      { icon: <Stethoscope size={20} />, title: 'Scadenze visite mediche', description: 'Controlla le visite in scadenza', path: '/athletes' },
    ],
  },
  {
    title: 'Area Sportiva',
    cards: [
      { icon: <Star size={20} />, title: 'Valuta atleta', description: 'Inserisci valutazioni sportive', path: '/athletes' },
    ],
  },
  {
    title: 'Documenti',
    cards: [
      { icon: <FileText size={20} />, title: 'Genera documento', description: 'Crea documenti da modello', path: '/documents' },
    ],
  },
  {
    title: 'Contabilità',
    cards: [
      { icon: <CreditCard size={20} />, title: 'Registra pagamento', description: 'Registra un nuovo movimento', path: '/financial/movements/transactions' },
      { icon: <Printer size={20} />, title: 'Stampa modulo', description: 'Stampa ricevute e moduli', path: '/financial/report/prints' },
      { icon: <Receipt size={20} />, title: 'Genera ricevuta', description: 'Crea una nuova ricevuta', path: '/financial/documents/receipts-revenues' },
      { icon: <BarChart3 size={20} />, title: 'Visualizza bilancio', description: 'Consulta il bilancio attuale', path: '/financial/report/balance' },
    ],
  },
  {
    title: 'Società',
    cards: [
      { icon: <UserPlus size={20} />, title: 'Invita atleti', description: 'Invita nuovi atleti alla piattaforma', path: '/athletes' },
      { icon: <Users size={20} />, title: 'Invita collaboratori', description: 'Aggiungi staff e dirigenti', path: '/staff/managerial' },
      { icon: <Calendar size={20} />, title: 'Calendario', description: 'Visualizza e crea eventi', path: '/calendar/events' },
      { icon: <MessageSquare size={20} />, title: 'Pubblica post', description: 'Pubblica nel feed dell\'app', path: '/communications/feed' },
    ],
  },
  {
    title: 'Link utili',
    cards: [
      { icon: <HelpCircle size={20} />, title: 'Centro assistenza', description: 'Trova risposte alle domande', path: '/quick-actions' },
      { icon: <PlayCircle size={20} />, title: 'Video tutorial', description: 'Guide video sulla piattaforma', path: '/quick-actions' },
      { icon: <ExternalLink size={20} />, title: 'ClaraSport.it', description: 'Visita il sito ufficiale', path: '/quick-actions' },
    ],
  },
]

export default function QuickActions() {
  const navigate = useNavigate()

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Azioni rapide</h1>

      {actionGroups.map(group => (
        <div key={group.title}>
          <h2 className="text-lg font-semibold text-gray-800 mb-3">{group.title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {group.cards.map(card => (
              <button
                key={card.title}
                onClick={() => navigate(card.path)}
                className="card p-4 text-left hover:shadow-md hover:border-blue-200 transition-all group"
              >
                <div className="p-2 bg-[#204798]/5 text-[#204798] rounded-lg w-fit mb-3 group-hover:bg-[#204798]/10 transition-colors">
                  {card.icon}
                </div>
                <h3 className="text-sm font-semibold text-gray-900">{card.title}</h3>
                <p className="text-xs text-gray-500 mt-1">{card.description}</p>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
