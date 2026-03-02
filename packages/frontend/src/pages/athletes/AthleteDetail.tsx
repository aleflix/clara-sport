import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { ArrowLeft, Save, FileText, Download, Plus } from 'lucide-react'
import { format, differenceInYears } from 'date-fns'
import clsx from 'clsx'
import api from '../../hooks/useApi'

interface Athlete {
  id: string
  nome: string
  cognome: string
  data_nascita: string
  email: string
  telefono: string
  codice_fiscale: string
  indirizzo: string
  citta: string
  cap: string
  provincia: string
  nazione: string
  luogo_nascita: string
  sesso: string
  note: string
  gruppi: { id: string; nome: string }[]
  app_status: string
  tessera_status: string
  stato_conferma: string
}

interface Consent {
  id: string
  tipo: string
  stato: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  data_risposta?: string
}

interface Transaction {
  id: string
  descrizione: string
  importo: number
  data: string
  tipo: 'ENTRATA' | 'USCITA'
  stato: string
}

interface Document {
  id: string
  template: string
  data_generazione: string
  download_url: string
}

const TABS = ['Anagrafica', 'Gruppi', 'Consensi', 'Pagamenti', 'Documenti'] as const
type Tab = typeof TABS[number]

export default function AthleteDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('Anagrafica')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<Partial<Athlete>>({})

  const { data: athlete, isLoading } = useQuery({
    queryKey: ['athlete', id],
    queryFn: () => api.get<Athlete>(`/athletes/${id}`).then(r => r.data),
    enabled: !!id,
  })

  const { data: consents = [] } = useQuery({
    queryKey: ['athlete-consents', id],
    queryFn: () => api.get<Consent[]>(`/athletes/${id}/consents`).then(r => r.data),
    enabled: !!id && activeTab === 'Consensi',
  })

  const { data: transactions = [] } = useQuery({
    queryKey: ['athlete-transactions', id],
    queryFn: () => api.get<Transaction[]>(`/athletes/${id}/transactions`).then(r => r.data),
    enabled: !!id && activeTab === 'Pagamenti',
  })

  const { data: documents = [], isLoading: documentsLoading, isError: documentsError } = useQuery({
    queryKey: ['athlete-documents', id],
    queryFn: () => api.get<Document[]>(`/documents?athleteId=${id}`).then(r => r.data),
    enabled: !!id && activeTab === 'Documenti',
  })

  const updateMutation = useMutation({
    mutationFn: (data: Partial<Athlete>) => api.put(`/athletes/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['athlete', id] })
      toast.success('Atleta aggiornato')
      setEditing(false)
    },
    onError: () => toast.error('Errore nell\'aggiornamento'),
  })

  function startEdit() {
    if (athlete) setForm(athlete)
    setEditing(true)
  }

  function handleSave() {
    updateMutation.mutate(form)
  }

  if (isLoading) {
    return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
  }

  if (!athlete) {
    return <div className="py-12 text-center text-gray-500">Atleta non trovato</div>
  }

  const age = athlete.data_nascita ? differenceInYears(new Date(), new Date(athlete.data_nascita)) : null

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/athletes" className="text-gray-400 hover:text-gray-600"><ArrowLeft className="h-5 w-5" /></Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{athlete.cognome} {athlete.nome}</h1>
          <p className="text-sm text-gray-500">{age !== null ? `${age} anni` : ''} {athlete.codice_fiscale && `· CF: ${athlete.codice_fiscale}`}</p>
        </div>
      </div>

      {/* Profile card */}
      <div className="flex gap-4 rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#204798]/10 text-xl font-bold text-[#204798]">
          {athlete.nome[0]}{athlete.cognome[0]}
        </div>
        <div className="flex-1 grid grid-cols-4 gap-4 text-sm">
          <div><span className="text-gray-500">Email</span><p className="font-medium">{athlete.email || '-'}</p></div>
          <div><span className="text-gray-500">Telefono</span><p className="font-medium">{athlete.telefono || '-'}</p></div>
          <div><span className="text-gray-500">App</span><p>{statusBadge(athlete.app_status)}</p></div>
          <div><span className="text-gray-500">Tessera</span><p>{statusBadge(athlete.tessera_status)}</p></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={clsx('border-b-2 px-1 py-3 text-sm font-medium', activeTab === tab ? 'border-[#204798] text-[#204798]' : 'border-transparent text-gray-500 hover:text-gray-700')}>
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {activeTab === 'Anagrafica' && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Dati Anagrafici</h3>
            {editing ? (
              <button onClick={handleSave} className="flex items-center gap-2 rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82]">
                <Save className="h-4 w-4" /> Salva
              </button>
            ) : (
              <button onClick={startEdit} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Modifica</button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-4">
            {([
              ['nome', 'Nome'], ['cognome', 'Cognome'], ['data_nascita', 'Data di Nascita'],
              ['luogo_nascita', 'Luogo di Nascita'], ['sesso', 'Sesso'], ['codice_fiscale', 'Codice Fiscale'],
              ['email', 'Email'], ['telefono', 'Telefono'], ['indirizzo', 'Indirizzo'],
              ['citta', 'Città'], ['cap', 'CAP'], ['provincia', 'Provincia'],
              ['nazione', 'Nazione'],
            ] as [keyof Athlete, string][]).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-sm text-gray-500">{label}</label>
                {editing ? (
                  <input
                    type={key === 'data_nascita' ? 'date' : 'text'}
                    value={(form[key] as string) || ''}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                ) : (
                  <p className="text-sm font-medium text-gray-900">
                    {key === 'data_nascita' && athlete[key] ? format(new Date(athlete[key] as string), 'dd/MM/yyyy') : (athlete[key] as string) || '-'}
                  </p>
                )}
              </div>
            ))}
          </div>
          {!editing && (
            <div className="mt-4">
              <label className="mb-1 block text-sm text-gray-500">Note</label>
              <p className="text-sm text-gray-900">{athlete.note || '-'}</p>
            </div>
          )}
          {editing && (
            <div className="mt-4">
              <label className="mb-1 block text-sm text-gray-500">Note</label>
              <textarea value={form.note || ''} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" rows={3} />
            </div>
          )}
        </div>
      )}

      {activeTab === 'Gruppi' && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold">Gruppi</h3>
          {athlete.gruppi.length === 0 ? (
            <p className="text-sm text-gray-500">Nessun gruppo assegnato</p>
          ) : (
            <div className="space-y-2">
              {athlete.gruppi.map(g => (
                <div key={g.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                  <span className="text-sm font-medium">{g.nome}</span>
                  <Link to="/groups" className="text-sm text-[#204798] hover:underline">Vai al gruppo</Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'Consensi' && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold">Consensi</h3>
          {consents.length === 0 ? (
            <p className="text-sm text-gray-500">Nessun consenso registrato</p>
          ) : (
            <div className="space-y-2">
              {consents.map(c => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                  <span className="text-sm">{c.tipo.replace(/_/g, ' ')}</span>
                  <div className="flex items-center gap-3">
                    {c.data_risposta && <span className="text-xs text-gray-400">{format(new Date(c.data_risposta), 'dd/MM/yyyy')}</span>}
                    {consentBadge(c.stato)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'Pagamenti' && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold">Pagamenti</h3>
          {transactions.length === 0 ? (
            <p className="text-sm text-gray-500">Nessuna transazione</p>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">Data</th>
                  <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">Descrizione</th>
                  <th className="px-4 py-2 text-right text-xs font-medium uppercase text-gray-500">Importo</th>
                  <th className="px-4 py-2 text-center text-xs font-medium uppercase text-gray-500">Stato</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transactions.map(t => (
                  <tr key={t.id}>
                    <td className="px-4 py-2 text-sm text-gray-600">{format(new Date(t.data), 'dd/MM/yyyy')}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{t.descrizione}</td>
                    <td className={clsx('px-4 py-2 text-right text-sm font-medium', t.tipo === 'ENTRATA' ? 'text-green-600' : 'text-[#F5333F]')}>
                      {t.tipo === 'USCITA' ? '-' : ''}€{t.importo.toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-center text-sm">{statusBadge(t.stato)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'Documenti' && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Documenti</h3>
            <button onClick={() => navigate('/documents')} className="flex items-center gap-2 rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82]">
              <Plus className="h-4 w-4" /> Genera nuovo documento
            </button>
          </div>
          {documentsLoading ? (
            <div className="flex justify-center py-8"><div className="h-6 w-6 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
          ) : documentsError ? (
            <p className="text-sm text-red-500">Errore nel caricamento dei documenti</p>
          ) : documents.length === 0 ? (
            <p className="text-sm text-gray-500">Nessun documento generato</p>
          ) : (
            <div className="space-y-2">
              {documents.map(doc => (
                <div key={doc.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{doc.template}</p>
                      <p className="text-xs text-gray-500">Generato il {format(new Date(doc.data_generazione), 'dd/MM/yyyy')}</p>
                    </div>
                  </div>
                  <a href={doc.download_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-[#204798] hover:underline">
                    <Download className="h-4 w-4" /> Scarica
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function statusBadge(status: string) {
  const colors: Record<string, string> = {
    VALIDA: 'bg-green-100 text-green-800', SCADUTA: 'bg-red-100 text-red-800',
    IN_ATTESA: 'bg-yellow-100 text-yellow-800', NESSUNA: 'bg-gray-100 text-gray-800',
    ATTIVO: 'bg-green-100 text-green-800', INVITATO: 'bg-[#204798]/10 text-[#204798]',
    NON_REGISTRATO: 'bg-gray-100 text-gray-800', PAGATO: 'bg-green-100 text-green-800',
    DA_PAGARE: 'bg-red-100 text-red-800', PARZIALE: 'bg-yellow-100 text-yellow-800',
  }
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-800'}`}>
      {status?.replace(/_/g, ' ') || '-'}
    </span>
  )
}

function consentBadge(stato: string) {
  const colors: Record<string, string> = {
    ACCETTATO: 'bg-green-100 text-green-800',
    RIFIUTATO: 'bg-red-100 text-red-800',
    IN_ATTESA: 'bg-yellow-100 text-yellow-800',
  }
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${colors[stato] || 'bg-gray-100 text-gray-800'}`}>
      {stato.replace(/_/g, ' ')}
    </span>
  )
}
