import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, X } from 'lucide-react'
import api from '../../hooks/useApi'

interface Federation {
  id: string
  nome: string
  sigla: string
  numeroAffiliazione: string
  stagione: string
}

interface FederationForm {
  nome: string
  sigla: string
  numeroAffiliazione: string
  stagione: string
}

const SEASONS = ['2025/2026', '2024/2025', '2023/2024']

export default function Federations() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Federation | null>(null)
  const [form, setForm] = useState<FederationForm>({ nome: '', sigla: '', numeroAffiliazione: '', stagione: SEASONS[0] })

  const { data: federations = [], isLoading } = useQuery({
    queryKey: ['federations'],
    queryFn: () => api.get<Federation[]>('/api/organizations/current/federations').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: FederationForm) =>
      editing
        ? api.put(`/api/organizations/current/federations/${editing.id}`, data)
        : api.post('/api/organizations/current/federations', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['federations'] })
      toast.success(editing ? 'Federazione aggiornata' : 'Federazione aggiunta')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/organizations/current/federations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['federations'] })
      toast.success('Federazione eliminata')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() =>
    federations.filter(f =>
      f.nome.toLowerCase().includes(search.toLowerCase()) ||
      f.sigla.toLowerCase().includes(search.toLowerCase())
    ), [federations, search])

  function openCreate() {
    setEditing(null)
    setForm({ nome: '', sigla: '', numeroAffiliazione: '', stagione: SEASONS[0] })
    setModalOpen(true)
  }

  function openEdit(fed: Federation) {
    setEditing(fed)
    setForm({ nome: fed.nome, sigla: fed.sigla, numeroAffiliazione: fed.numeroAffiliazione, stagione: fed.stagione })
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Federazioni</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuova Federazione
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Cerca federazione..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">
          Nessuna federazione trovata
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Sigla</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">N. Affiliazione</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Stagione</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(fed => (
                <tr key={fed.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{fed.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{fed.sigla}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{fed.numeroAffiliazione}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{fed.stagione}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openEdit(fed)} className="mr-2 text-gray-400 hover:text-blue-600">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => { if (confirm(`Eliminare "${fed.nome}"?`)) deleteMutation.mutate(fed.id) }} className="text-gray-400 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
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
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Federazione' : 'Nuova Federazione'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Nome</label>
                <input type="text" required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Sigla</label>
                <input type="text" required value={form.sigla} onChange={e => setForm(f => ({ ...f, sigla: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Numero Affiliazione</label>
                <input type="text" value={form.numeroAffiliazione} onChange={e => setForm(f => ({ ...f, numeroAffiliazione: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Stagione</label>
                <select value={form.stagione} onChange={e => setForm(f => ({ ...f, stagione: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                  {SEASONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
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
