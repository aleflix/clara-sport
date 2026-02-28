import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Search, Copy, X, Pencil, Trash2, Lock, Unlock, Link2 } from 'lucide-react'
import api from '../../hooks/useApi'

interface EnrollForm {
  id: string
  nome: string
  disponibile_per: string
  stato: 'APERTO' | 'CHIUSO' | 'BOZZA'
  richieste: number
  stagione: string
  gestioneStagione: 'AUTOMATICA' | 'MANUALE'
}

interface FormData {
  nome: string
  disponibile_per: string
  stagione: string
}

const SEASONS = ['2025/2026', '2024/2025', '2023/2024']
const STATUS_COLORS: Record<string, string> = {
  APERTO: 'bg-green-100 text-green-800',
  CHIUSO: 'bg-red-100 text-red-800',
  BOZZA: 'bg-gray-100 text-gray-800',
}

export default function EnrollForms() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<EnrollForm | null>(null)
  const [form, setForm] = useState<FormData>({ nome: '', disponibile_per: 'ATLETI', stagione: SEASONS[0] })

  const { data: forms = [], isLoading } = useQuery({
    queryKey: ['enroll-forms'],
    queryFn: () => api.get<EnrollForm[]>('/api/enroll-forms').then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: FormData) => api.post('/api/enroll-forms', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['enroll-forms'] }); toast.success('Modulo creato'); closeModal() },
    onError: () => toast.error('Errore nella creazione'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<EnrollForm> }) => api.put(`/api/enroll-forms/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['enroll-forms'] }); toast.success('Modulo aggiornato'); closeModal() },
    onError: () => toast.error('Errore nell\'aggiornamento'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/enroll-forms/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['enroll-forms'] }); toast.success('Modulo eliminato') },
    onError: () => toast.error('Errore nell\'eliminazione'),
  })

  const filtered = useMemo(() => {
    let result = forms
    if (search) result = result.filter(f => f.nome.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter) result = result.filter(f => f.stato === statusFilter)
    return result
  }, [forms, search, statusFilter])

  function openCreate() { setEditing(null); setForm({ nome: '', disponibile_per: 'ATLETI', stagione: SEASONS[0] }); setModalOpen(true) }
  function openEdit(f: EnrollForm) { setEditing(f); setForm({ nome: f.nome, disponibile_per: f.disponibile_per, stagione: f.stagione }); setModalOpen(true) }
  function closeModal() { setModalOpen(false); setEditing(null) }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editing) updateMutation.mutate({ id: editing.id, data: form })
    else createMutation.mutate(form)
  }

  function handleDuplicate(f: EnrollForm) {
    createMutation.mutate({ nome: `${f.nome} (copia)`, disponibile_per: f.disponibile_per, stagione: f.stagione })
  }

  function handleToggleStatus(f: EnrollForm) {
    const newStatus = f.stato === 'APERTO' ? 'CHIUSO' : 'APERTO'
    updateMutation.mutate({ id: f.id, data: { stato: newStatus } as Partial<EnrollForm> })
  }

  function handleDelete(f: EnrollForm) {
    if (confirm(`Eliminare il modulo "${f.nome}"?`)) deleteMutation.mutate(f.id)
  }

  function copyPublicLink(f: EnrollForm) {
    const baseUrl = window.location.origin
    const url = `${baseUrl}/iscrizione/${f.id}`
    navigator.clipboard.writeText(url).then(() => {
      toast.success('Link pubblico copiato negli appunti')
    }).catch(() => {
      toast.error('Impossibile copiare il link')
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Moduli di Iscrizione</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuovo Modulo
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Cerca modulo..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">Tutti gli stati</option>
          <option value="APERTO">Aperto</option>
          <option value="CHIUSO">Chiuso</option>
          <option value="BOZZA">Bozza</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun modulo trovato</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome Modulo</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Disponibile per</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Stato</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Richieste</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Stagione</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Gestione Stagione</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(f => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{f.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{f.disponibile_per}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[f.stato]}`}>{f.stato}</span>
                  </td>
                  <td className="px-6 py-4 text-center text-sm text-gray-600">{f.richieste}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{f.stagione}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      f.gestioneStagione === 'AUTOMATICA' ? 'bg-blue-100 text-blue-800' : 'bg-orange-100 text-orange-800'
                    }`}>
                      {f.gestioneStagione === 'AUTOMATICA' ? 'Automatica' : 'Manuale'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {f.stato === 'APERTO' && (
                      <button onClick={() => copyPublicLink(f)} className="mr-1 text-gray-400 hover:text-green-600" title="Copia link pubblico"><Link2 className="h-4 w-4" /></button>
                    )}
                    <button onClick={() => openEdit(f)} className="mr-1 text-gray-400 hover:text-blue-600" title="Modifica"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => handleDuplicate(f)} className="mr-1 text-gray-400 hover:text-blue-600" title="Duplica"><Copy className="h-4 w-4" /></button>
                    <button onClick={() => handleToggleStatus(f)} className="mr-1 text-gray-400 hover:text-yellow-600" title={f.stato === 'APERTO' ? 'Chiudi' : 'Apri'}>
                      {f.stato === 'APERTO' ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                    </button>
                    <button onClick={() => handleDelete(f)} className="text-gray-400 hover:text-red-600" title="Elimina"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Modulo' : 'Nuovo Modulo'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><label className="mb-1 block text-sm font-medium text-gray-700">Nome</label><input required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
              <div><label className="mb-1 block text-sm font-medium text-gray-700">Disponibile per</label>
                <select value={form.disponibile_per} onChange={e => setForm(f => ({ ...f, disponibile_per: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                  <option value="ATLETI">Atleti</option>
                  <option value="TECNICI">Tecnici</option>
                  <option value="DIRIGENTI">Dirigenti</option>
                  <option value="TUTTI">Tutti</option>
                </select>
              </div>
              <div><label className="mb-1 block text-sm font-medium text-gray-700">Stagione</label>
                <select value={form.stagione} onChange={e => setForm(f => ({ ...f, stagione: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                  {SEASONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">{editing ? 'Salva' : 'Crea'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
