import { useState, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Search, Filter, ChevronDown, Settings, X, Plus, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import api from '../../hooks/useApi'

interface ConsentRow {
  id: string
  atleta_id: string
  atleta_nome: string
  atleta_cognome: string
  gruppo: string
  gruppoId: string
  liberatoria_foto: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  privacy_gdpr: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  marketing: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  salute: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  codice_comportamento: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  policy_figc: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  mog: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  codice_condotta: 'ACCETTATO' | 'RIFIUTATO' | 'IN_ATTESA'
  [key: string]: string
}

interface ConsentType {
  id: string
  key: string
  label: string
  descrizione: string
  obbligatorio: boolean
}

const DEFAULT_CONSENT_TYPES: { key: string; label: string }[] = [
  { key: 'liberatoria_foto', label: 'Liberatoria Foto/Video' },
  { key: 'privacy_gdpr', label: 'Privacy GDPR' },
  { key: 'marketing', label: 'Marketing' },
  { key: 'salute', label: 'Salute' },
  { key: 'codice_comportamento', label: 'Codice Comportamento' },
  { key: 'policy_figc', label: 'Policy FIGC' },
  { key: 'mog', label: 'MOG (Modello Organizzativo)' },
  { key: 'codice_condotta', label: 'Codice di condotta' },
]

export default function Consents() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statoFilter, setStatoFilter] = useState('')
  const [gruppoFilter, setGruppoFilter] = useState('')
  const [stagione, setStagione] = useState('')

  const { data: seasons = [] } = useQuery({
    queryKey: ['seasons'],
    queryFn: () => api.get<{ id: string; nome: string; isCurrent: boolean }[]>('/seasons').then(r => r.data),
  })

  // Imposta la stagione corrente di default appena le stagioni sono caricate
  useEffect(() => {
    if (seasons.length > 0 && !stagione) {
      const current = seasons.find(s => s.isCurrent) ?? seasons[0]
      setStagione(current.nome)
    }
  }, [seasons])
  const [showFilters, setShowFilters] = useState(false)
  const [configModalOpen, setConfigModalOpen] = useState(false)
  const [configForm, setConfigForm] = useState({ nome: '', descrizione: '', obbligatorio: false })
  const [editingType, setEditingType] = useState<ConsentType | null>(null)

  const { data: consents = [], isLoading } = useQuery({
    queryKey: ['consents', stagione],
    queryFn: () => api.get<ConsentRow[]>(`/consents?stagione=${stagione}`).then(r => r.data),
    enabled: !!stagione,
  })

  const { data: groups = [] } = useQuery({
    queryKey: ['groups', stagione],
    queryFn: () => api.get<{ id: string; nome: string }[]>(`/groups?stagione=${stagione}`).then(r => r.data),
  })

  const { data: customTypes = [] } = useQuery({
    queryKey: ['consent-types'],
    queryFn: () => api.get<ConsentType[]>('/consent-types').then(r => r.data),
  })

  const allConsentTypes = useMemo(() => {
    const custom = customTypes.map(ct => ({ key: ct.key, label: ct.label }))
    const merged = [...DEFAULT_CONSENT_TYPES]
    for (const c of custom) {
      if (!merged.find(m => m.key === c.key)) {
        merged.push(c)
      }
    }
    return merged
  }, [customTypes])

  const saveTypeMutation = useMutation({
    mutationFn: (data: { nome: string; descrizione: string; obbligatorio: boolean }) =>
      editingType
        ? api.put(`/consent-types/${editingType.id}`, data)
        : api.post('/consent-types', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consent-types'] })
      toast.success(editingType ? 'Tipo consenso aggiornato' : 'Tipo consenso creato')
      setConfigForm({ nome: '', descrizione: '', obbligatorio: false })
      setEditingType(null)
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteTypeMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/consent-types/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consent-types'] })
      toast.success('Tipo consenso eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() => {
    let result = consents
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(c => `${c.atleta_nome} ${c.atleta_cognome}`.toLowerCase().includes(s))
    }
    if (gruppoFilter) result = result.filter(c => c.gruppoId === gruppoFilter)
    if (statoFilter) {
      result = result.filter(c =>
        allConsentTypes.some(ct => c[ct.key] === statoFilter)
      )
    }
    return result
  }, [consents, search, gruppoFilter, statoFilter, allConsentTypes])

  function consentIcon(stato: string) {
    const colors: Record<string, string> = {
      ACCETTATO: 'bg-green-500',
      RIFIUTATO: 'bg-[#F5333F]',
      IN_ATTESA: 'bg-yellow-400',
    }
    return <span className={clsx('inline-block h-3 w-3 rounded-full', colors[stato] || 'bg-gray-300')} title={stato?.replace(/_/g, ' ') || 'Non registrato'} />
  }

  function openEditType(ct: ConsentType) {
    setEditingType(ct)
    setConfigForm({ nome: ct.label, descrizione: ct.descrizione, obbligatorio: ct.obbligatorio })
  }

  function handleSaveType(e: React.FormEvent) {
    e.preventDefault()
    saveTypeMutation.mutate(configForm)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Consensi</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setConfigModalOpen(true)} className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
            <Settings className="h-4 w-4" /> Configura
          </button>
          <select value={stagione} onChange={e => setStagione(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {seasons.map(s => <option key={s.id} value={s.nome}>{s.nome}</option>)}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Cerca atleta..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
          <Filter className="h-4 w-4" /> Filtri <ChevronDown className="h-3 w-3" />
        </button>
      </div>

      {showFilters && (
        <div className="flex flex-wrap gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <select value={statoFilter} onChange={e => setStatoFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Tutti gli stati</option>
            <option value="ACCETTATO">Accettato</option>
            <option value="RIFIUTATO">Rifiutato</option>
            <option value="IN_ATTESA">In attesa</option>
          </select>
          <select value={gruppoFilter} onChange={e => setGruppoFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Tutti i gruppi</option>
            {groups.map(g => <option key={g.id} value={g.id}>{g.nome}</option>)}
          </select>
        </div>
      )}

      <div className="flex items-center gap-6 text-xs text-gray-500">
        <div className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full bg-green-500" /> Accettato</div>
        <div className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full bg-[#F5333F]" /> Rifiutato</div>
        <div className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full bg-yellow-400" /> In attesa</div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun consenso trovato</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Atleta</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Gruppo</th>
                {allConsentTypes.map(ct => (
                  <th key={ct.key} className="px-4 py-3 text-center text-xs font-medium uppercase text-gray-500">{ct.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{c.atleta_cognome} {c.atleta_nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{c.gruppo || '-'}</td>
                  {allConsentTypes.map(ct => (
                    <td key={ct.key} className="px-4 py-4 text-center">{consentIcon(c[ct.key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {configModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Configura Tipi di Consenso</h2>
              <button onClick={() => { setConfigModalOpen(false); setEditingType(null); setConfigForm({ nome: '', descrizione: '', obbligatorio: false }) }} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-3 mb-6">
              {customTypes.length === 0 ? (
                <p className="text-sm text-gray-500">Nessun tipo personalizzato creato. I tipi predefiniti sono sempre disponibili.</p>
              ) : (
                customTypes.map(ct => (
                  <div key={ct.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{ct.label}</p>
                      <p className="text-xs text-gray-500">{ct.descrizione || '—'}</p>
                      {ct.obbligatorio && <span className="text-xs text-[#F5333F] font-medium">Obbligatorio</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEditType(ct)} className="text-gray-400 hover:text-[#204798] text-sm">Modifica</button>
                      <button onClick={() => { if (confirm('Eliminare questo tipo?')) deleteTypeMutation.mutate(ct.id) }} className="text-gray-400 hover:text-[#F5333F]"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">{editingType ? 'Modifica tipo' : 'Nuovo tipo di consenso'}</h3>
              <form onSubmit={handleSaveType} className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Nome</label>
                  <input type="text" required value={configForm.nome} onChange={e => setConfigForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Descrizione</label>
                  <textarea value={configForm.descrizione} onChange={e => setConfigForm(f => ({ ...f, descrizione: e.target.value }))} rows={2} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={configForm.obbligatorio} onChange={e => setConfigForm(f => ({ ...f, obbligatorio: e.target.checked }))} className="rounded border-gray-300" />
                  Obbligatorio
                </label>
                <div className="flex gap-3">
                  {editingType && (
                    <button type="button" onClick={() => { setEditingType(null); setConfigForm({ nome: '', descrizione: '', obbligatorio: false }) }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                  )}
                  <button type="submit" disabled={saveTypeMutation.isPending} className="flex items-center gap-2 rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82] disabled:opacity-50">
                    <Plus className="h-4 w-4" /> {editingType ? 'Aggiorna' : 'Aggiungi'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
