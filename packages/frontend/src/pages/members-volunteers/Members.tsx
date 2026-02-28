import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, X } from 'lucide-react'
import api from '../../hooks/useApi'

interface Member {
  id: string
  nome: string
  cognome: string
  dataIscrizione: string
  quota: number
  pagato: boolean
}

interface MemberForm {
  nome: string
  cognome: string
  dataIscrizione: string
  quota: string
  pagato: boolean
}

export default function Members() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)
  const [form, setForm] = useState<MemberForm>({ nome: '', cognome: '', dataIscrizione: '', quota: '', pagato: false })

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['members'],
    queryFn: () => api.get<Member[]>('/api/members').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: MemberForm) =>
      editing ? api.put(`/api/members/${editing.id}`, data) : api.post('/api/members', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] })
      toast.success(editing ? 'Socio aggiornato' : 'Socio aggiunto')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/members/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] })
      toast.success('Socio eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() =>
    members.filter(m =>
      `${m.nome} ${m.cognome}`.toLowerCase().includes(search.toLowerCase())
    ), [members, search])

  function openCreate() {
    setEditing(null)
    setForm({ nome: '', cognome: '', dataIscrizione: '', quota: '', pagato: false })
    setModalOpen(true)
  }

  function openEdit(m: Member) {
    setEditing(m)
    setForm({ nome: m.nome, cognome: m.cognome, dataIscrizione: m.dataIscrizione, quota: String(m.quota), pagato: m.pagato })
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
        <h1 className="text-2xl font-bold text-gray-900">Soci</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuovo Socio
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Cerca socio..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun socio trovato</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Cognome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Data Iscrizione</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Quota</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Pagato</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(m => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{m.cognome}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{m.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{m.dataIscrizione ? new Date(m.dataIscrizione).toLocaleDateString('it-IT') : '—'}</td>
                  <td className="px-6 py-4 text-right text-sm text-gray-700">{new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(m.quota)}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${m.pagato ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {m.pagato ? 'Si' : 'No'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openEdit(m)} className="mr-2 text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => { if (confirm(`Eliminare "${m.cognome} ${m.nome}"?`)) deleteMutation.mutate(m.id) }} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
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
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Socio' : 'Nuovo Socio'}</h2>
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
                <label className="mb-1 block text-sm font-medium text-gray-700">Data Iscrizione</label>
                <input type="date" value={form.dataIscrizione} onChange={e => setForm(f => ({ ...f, dataIscrizione: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Quota (EUR)</label>
                <input type="number" step="0.01" value={form.quota} onChange={e => setForm(f => ({ ...f, quota: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="pagato" checked={form.pagato} onChange={e => setForm(f => ({ ...f, pagato: e.target.checked }))} className="rounded border-gray-300" />
                <label htmlFor="pagato" className="text-sm font-medium text-gray-700">Pagato</label>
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
