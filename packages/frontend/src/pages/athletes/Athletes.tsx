import { useState, useMemo, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Plus, Search, Download, Upload, Filter, ChevronDown, MoreHorizontal } from 'lucide-react'
import { format, differenceInYears } from 'date-fns'
import api from '../../hooks/useApi'

interface Athlete {
  id: string
  nome: string
  cognome: string
  data_nascita: string
  email: string
  telefono: string
  codice_fiscale: string
  gruppi: { id: string; nome: string }[]
  app_status: 'ATTIVO' | 'INVITATO' | 'NON_REGISTRATO'
  tessera_status: 'VALIDA' | 'SCADUTA' | 'IN_ATTESA' | 'NESSUNA'
  stato_conferma: 'CONFERMATO' | 'DA_CONFERMARE' | 'RIFIUTATO'
}

interface AthleteForm {
  nome: string
  cognome: string
  data_nascita: string
  email: string
  telefono: string
  codice_fiscale: string
}

const SEASONS = ['2025/2026', '2024/2025', '2023/2024']
const PAGE_SIZE = 25

export default function Athletes() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [stagione, setStagione] = useState(SEASONS[0])
  const [statoConferma, setStatoConferma] = useState('')
  const [gruppoFilter, setGruppoFilter] = useState(searchParams.get('groupId') || '')
  const [annoNascita, setAnnoNascita] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [modalOpen, setModalOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [form, setForm] = useState<AthleteForm>({ nome: '', cognome: '', data_nascita: '', email: '', telefono: '', codice_fiscale: '' })
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [batchMenuOpen, setBatchMenuOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: athletes = [], isLoading } = useQuery({
    queryKey: ['athletes', stagione],
    queryFn: () => api.get<Athlete[]>(`/athletes?stagione=${stagione}`).then(r => r.data),
  })

  const { data: groups = [] } = useQuery({
    queryKey: ['groups', stagione],
    queryFn: () => api.get<{ id: string; nome: string }[]>(`/groups?stagione=${stagione}`).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: AthleteForm) => api.post('/athletes', { ...data, stagione }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['athletes'] })
      toast.success('Atleta aggiunto')
      setModalOpen(false)
      setForm({ nome: '', cognome: '', data_nascita: '', email: '', telefono: '', codice_fiscale: '' })
    },
    onError: () => toast.error('Errore nell\'aggiunta dell\'atleta'),
  })

  const importMutation = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      return api.post('/athletes/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['athletes'] })
      toast.success('Importazione completata')
    },
    onError: () => toast.error('Errore nell\'importazione del file'),
  })

  const bulkMutation = useMutation({
    mutationFn: (payload: { action: 'archive' | 'delete'; ids: string[] }) =>
      api.post('/athletes/bulk', payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['athletes'] })
      setSelected(new Set())
      toast.success(variables.action === 'archive' ? 'Atleti archiviati' : 'Atleti eliminati')
    },
    onError: () => toast.error('Errore nell\'operazione'),
  })

  const filtered = useMemo(() => {
    let result = athletes
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(a =>
        `${a.nome} ${a.cognome}`.toLowerCase().includes(s) ||
        a.email?.toLowerCase().includes(s) ||
        a.codice_fiscale?.toLowerCase().includes(s)
      )
    }
    if (statoConferma) result = result.filter(a => a.stato_conferma === statoConferma)
    if (gruppoFilter) result = result.filter(a => a.gruppi.some(g => g.id === gruppoFilter))
    if (annoNascita) result = result.filter(a => a.data_nascita?.startsWith(annoNascita))
    return result
  }, [athletes, search, statoConferma, gruppoFilter, annoNascita])

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (selected.size === paged.length) setSelected(new Set())
    else setSelected(new Set(paged.map(a => a.id)))
  }

  function calcAge(dob: string) {
    if (!dob) return '-'
    return differenceInYears(new Date(), new Date(dob))
  }

  function statusBadge(status: string) {
    const colors: Record<string, string> = {
      VALIDA: 'bg-green-100 text-green-800',
      SCADUTA: 'bg-red-100 text-red-800',
      IN_ATTESA: 'bg-yellow-100 text-yellow-800',
      NESSUNA: 'bg-gray-100 text-gray-800',
      ATTIVO: 'bg-green-100 text-green-800',
      INVITATO: 'bg-[#204798]/10 text-[#204798]',
      NON_REGISTRATO: 'bg-gray-100 text-gray-800',
    }
    return (
      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-800'}`}>
        {status ? status.replace(/_/g, ' ') : '—'}
      </span>
    )
  }

  function handleExport() {
    api.get(`/athletes/export?stagione=${stagione}`, { responseType: 'blob' })
      .then(res => {
        const blob = new Blob([res.data], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `atleti_${stagione}.csv`
        a.click()
        URL.revokeObjectURL(url)
        toast.success('Export completato')
      })
      .catch(() => toast.error('Errore nell\'esportazione'))
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      importMutation.mutate(file)
    }
    e.target.value = ''
  }

  function handleBulkAction(action: 'archive' | 'delete') {
    const ids = Array.from(selected)
    const label = action === 'archive' ? 'archiviare' : 'eliminare'
    if (confirm(`Vuoi ${label} ${ids.length} atleti selezionati?`)) {
      bulkMutation.mutate({ action, ids })
    }
    setBatchMenuOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Atleti</h1>
        <div className="flex items-center gap-3">
          <select value={stagione} onChange={e => setStagione(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {SEASONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={handleExport} className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
            <Download className="h-4 w-4" /> Esporta
          </button>
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImportFile} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
            <Upload className="h-4 w-4" /> Importa
          </button>
          <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82]">
            <Plus className="h-4 w-4" /> Aggiungi Atleta
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Cerca per nome, email o CF..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
          <Filter className="h-4 w-4" /> Filtri <ChevronDown className="h-3 w-3" />
        </button>
      </div>

      {showFilters && (
        <div className="flex flex-wrap gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <select value={statoConferma} onChange={e => setStatoConferma(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Tutti gli stati</option>
            <option value="CONFERMATO">Confermato</option>
            <option value="DA_CONFERMARE">Da confermare</option>
            <option value="RIFIUTATO">Rifiutato</option>
          </select>
          <select value={gruppoFilter} onChange={e => setGruppoFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Tutti i gruppi</option>
            {groups.map(g => <option key={g.id} value={g.id}>{g.nome}</option>)}
          </select>
          <input type="number" placeholder="Anno nascita" value={annoNascita} onChange={e => setAnnoNascita(e.target.value)} className="w-32 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </div>
      )}

      {selected.size > 0 && (
        <div className="flex items-center gap-4 rounded-lg bg-[#204798]/5 px-4 py-2 text-sm text-[#204798]">
          <span>{selected.size} selezionati</span>
          <div className="relative">
            <button onClick={() => setBatchMenuOpen(!batchMenuOpen)} className="flex items-center gap-1 rounded-lg border border-[#204798]/50 bg-white px-3 py-1 text-sm text-blue-700 hover:bg-[#204798]/5">
              Azioni selezionati <ChevronDown className="h-3 w-3" />
            </button>
            {batchMenuOpen && (
              <div className="absolute left-0 top-8 z-10 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                <button onClick={() => handleBulkAction('archive')} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-50">
                  Archivia selezionati
                </button>
                <button onClick={() => handleBulkAction('delete')} className="block w-full px-4 py-2 text-left text-sm text-[#F5333F] hover:bg-gray-50">
                  Elimina selezionati
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun atleta trovato</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3"><input type="checkbox" checked={selected.size === paged.length && paged.length > 0} onChange={toggleAll} className="rounded border-gray-300" /></th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Data Nascita</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase text-gray-500">Età</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Telefono</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">CF</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Gruppi</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase text-gray-500">App</th>
                  <th className="px-4 py-3 text-center text-xs font-medium uppercase text-gray-500">Tessera</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {paged.map(athlete => (
                  <tr key={athlete.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/athletes/${athlete.id}`)}>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.has(athlete.id)} onChange={() => toggleSelect(athlete.id)} className="rounded border-gray-300" />
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{athlete.cognome} {athlete.nome}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{athlete.data_nascita ? format(new Date(athlete.data_nascita), 'dd/MM/yyyy') : '-'}</td>
                    <td className="px-4 py-3 text-center text-sm text-gray-600">{calcAge(athlete.data_nascita)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{athlete.email || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{athlete.telefono || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 font-mono">{athlete.codice_fiscale || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{(athlete.gruppi ?? []).map((g: any) => g.nome).join(', ') || '-'}</td>
                    <td className="px-4 py-3 text-center">{statusBadge(athlete.app_status)}</td>
                    <td className="px-4 py-3 text-center">{statusBadge(athlete.tessera_status)}</td>
                    <td className="relative px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                      <button onClick={() => setMenuOpen(menuOpen === athlete.id ? null : athlete.id)} className="text-gray-400 hover:text-gray-600">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                      {menuOpen === athlete.id && (
                        <div className="absolute right-4 top-10 z-10 w-40 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                          <button onClick={() => { navigate(`/athletes/${athlete.id}`); setMenuOpen(null) }} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-50">Dettaglio</button>
                          <button onClick={() => setMenuOpen(null)} className="block w-full px-4 py-2 text-left text-sm text-[#F5333F] hover:bg-gray-50">Archivia</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">{filtered.length} atleti totali</p>
              <div className="flex gap-1">
                {Array.from({ length: totalPages }, (_, i) => (
                  <button key={i} onClick={() => setPage(i)} className={`rounded px-3 py-1 text-sm ${page === i ? 'bg-[#204798] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Aggiungi Atleta</h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>
            <form onSubmit={e => { e.preventDefault(); createMutation.mutate(form) }} className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Nome</label>
                <input required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Cognome</label>
                <input required value={form.cognome} onChange={e => setForm(f => ({ ...f, cognome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Data di Nascita</label>
                <input type="date" value={form.data_nascita} onChange={e => setForm(f => ({ ...f, data_nascita: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Codice Fiscale</label>
                <input value={form.codice_fiscale} onChange={e => setForm(f => ({ ...f, codice_fiscale: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Telefono</label>
                <input value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                <button type="submit" className="rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82]">Aggiungi</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
