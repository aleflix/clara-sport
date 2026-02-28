import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, X } from 'lucide-react'
import api from '../../hooks/useApi'

interface Volunteer {
  id: string
  nome: string
  cognome: string
  codiceFiscale: string
  attivita: string
  oreSvolte: number
}

interface VolunteerForm {
  nome: string
  cognome: string
  codiceFiscale: string
  attivita: string
  oreSvolte: string
}

export default function Volunteers() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Volunteer | null>(null)
  const [form, setForm] = useState<VolunteerForm>({ nome: '', cognome: '', codiceFiscale: '', attivita: '', oreSvolte: '0' })

  const { data: volunteers = [], isLoading } = useQuery({
    queryKey: ['volunteers'],
    queryFn: () => api.get<Volunteer[]>('/api/volunteers').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: VolunteerForm) =>
      editing ? api.put(`/api/volunteers/${editing.id}`, data) : api.post('/api/volunteers', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] })
      toast.success(editing ? 'Volontario aggiornato' : 'Volontario aggiunto')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/volunteers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] })
      toast.success('Volontario eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() =>
    volunteers.filter(v =>
      `${v.nome} ${v.cognome}`.toLowerCase().includes(search.toLowerCase())
    ), [volunteers, search])

  function openCreate() {
    setEditing(null)
    setForm({ nome: '', cognome: '', codiceFiscale: '', attivita: '', oreSvolte: '0' })
    setModalOpen(true)
  }

  function openEdit(v: Volunteer) {
    setEditing(v)
    setForm({ nome: v.nome, cognome: v.cognome, codiceFiscale: v.codiceFiscale, attivita: v.attivita, oreSvolte: String(v.oreSvolte) })
    setModalOpen(true)
  }

  function closeModal() { setModalOpen(false); setEditing(null) }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Volontari</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuovo Volontario
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Cerca volontario..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun volontario trovato</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Cognome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Codice Fiscale</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Attivita</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Ore Svolte</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(v => (
                <tr key={v.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{v.cognome}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{v.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-700 font-mono">{v.codiceFiscale}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{v.attivita}</td>
                  <td className="px-6 py-4 text-right text-sm text-gray-700">{v.oreSvolte}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openEdit(v)} className="mr-2 text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => { if (confirm(`Eliminare "${v.cognome} ${v.nome}"?`)) deleteMutation.mutate(v.id) }} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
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
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Volontario' : 'Nuovo Volontario'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Nome</label>
                <input type="text" required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Cognome</label>
                <input type="text" required value={form.cognome} onChange={e => setForm(f => ({ ...f, cognome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Codice Fiscale</label>
                <input type="text" value={form.codiceFiscale} onChange={e => setForm(f => ({ ...f, codiceFiscale: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Attivita</label>
                <input type="text" value={form.attivita} onChange={e => setForm(f => ({ ...f, attivita: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Ore Svolte</label>
                <input type="number" value={form.oreSvolte} onChange={e => setForm(f => ({ ...f, oreSvolte: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                <button type="submit" disabled={saveMutation.isPending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">
                  {saveMutation.isPending ? 'Salvataggio...' : 'Salva'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
