import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Search, Download, X, Pencil, Trash2, Copy, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../../hooks/useApi'

interface Group {
  id: string
  nome: string
  tipo: string
  atleti_count: number
  tecnici_count: number
  dirigenti_count: number
  stagione: string
}

interface GroupForm {
  nome: string
  tipo: string
}

const SEASONS = ['2025/2026', '2024/2025', '2023/2024']

export default function Groups() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [stagione, setStagione] = useState(SEASONS[0])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Group | null>(null)
  const [form, setForm] = useState<GroupForm>({ nome: '', tipo: 'SQUADRA' })
  const [minAtleti, setMinAtleti] = useState('')
  const [maxAtleti, setMaxAtleti] = useState('')

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['groups', stagione],
    queryFn: () => api.get<Group[]>(`/api/groups?stagione=${stagione}`).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: GroupForm) => api.post('/api/groups', { ...data, stagione }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      toast.success('Gruppo creato')
      closeModal()
    },
    onError: () => toast.error('Errore nella creazione del gruppo'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: GroupForm }) => api.put(`/api/groups/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      toast.success('Gruppo aggiornato')
      closeModal()
    },
    onError: () => toast.error('Errore nell\'aggiornamento del gruppo'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/groups/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      toast.success('Gruppo eliminato')
    },
    onError: () => toast.error('Errore nell\'eliminazione del gruppo'),
  })

  const duplicateMutation = useMutation({
    mutationFn: (group: Group) => api.post('/api/groups', { nome: `Copia di ${group.nome}`, tipo: group.tipo, stagione }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      toast.success('Gruppo duplicato')
    },
    onError: () => toast.error('Errore nella duplicazione del gruppo'),
  })

  const filtered = useMemo(() => {
    let result = groups.filter(g =>
      g.nome.toLowerCase().includes(search.toLowerCase())
    )
    if (minAtleti) result = result.filter(g => g.atleti_count >= Number(minAtleti))
    if (maxAtleti) result = result.filter(g => g.atleti_count <= Number(maxAtleti))
    return result
  }, [groups, search, minAtleti, maxAtleti])

  function openCreate() {
    setEditing(null)
    setForm({ nome: '', tipo: 'SQUADRA' })
    setModalOpen(true)
  }

  function openEdit(group: Group) {
    setEditing(group)
    setForm({ nome: group.nome, tipo: group.tipo })
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form })
    } else {
      createMutation.mutate(form)
    }
  }

  function handleDelete(group: Group) {
    if (confirm(`Eliminare il gruppo "${group.nome}"?`)) {
      deleteMutation.mutate(group.id)
    }
  }

  function handleExport() {
    const csv = [
      ['Nome', 'Tipo', 'Atleti', 'Tecnici', 'Dirigenti', 'Totale'].join(','),
      ...filtered.map(g =>
        [g.nome, g.tipo, g.atleti_count, g.tecnici_count, g.dirigenti_count, g.atleti_count + g.tecnici_count + g.dirigenti_count].join(',')
      ),
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gruppi_${stagione}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Gruppi</h1>
        <div className="flex items-center gap-3">
          <select
            value={stagione}
            onChange={e => setStagione(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            {SEASONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button onClick={handleExport} className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
            <Download className="h-4 w-4" /> Esporta
          </button>
          <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
            <Plus className="h-4 w-4" /> Nuovo Gruppo
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Cerca gruppo..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm"
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>Atleti:</span>
          <input type="number" placeholder="Min" value={minAtleti} onChange={e => setMinAtleti(e.target.value)} className="w-20 rounded-lg border border-gray-300 px-2 py-2 text-sm" />
          <span>-</span>
          <input type="number" placeholder="Max" value={maxAtleti} onChange={e => setMaxAtleti(e.target.value)} className="w-20 rounded-lg border border-gray-300 px-2 py-2 text-sm" />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">
          Nessun gruppo trovato
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Atleti</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Tecnici</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Dirigenti</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Totale</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(group => (
                <tr key={group.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900">{group.nome}</span>
                      <Link to={`/athletes?groupId=${group.id}`} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                        <Users className="h-3 w-3" /> Vai agli atleti
                      </Link>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-sm text-gray-600">{group.atleti_count}</td>
                  <td className="px-6 py-4 text-center text-sm text-gray-600">{group.tecnici_count}</td>
                  <td className="px-6 py-4 text-center text-sm text-gray-600">{group.dirigenti_count}</td>
                  <td className="px-6 py-4 text-center text-sm font-medium text-gray-900">
                    {group.atleti_count + group.tecnici_count + group.dirigenti_count}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openEdit(group)} className="mr-2 text-gray-400 hover:text-blue-600" title="Modifica">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => duplicateMutation.mutate(group)} className="mr-2 text-gray-400 hover:text-blue-600" title="Duplica">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(group)} className="text-gray-400 hover:text-red-600" title="Elimina">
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
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Gruppo' : 'Nuovo Gruppo'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Nome</label>
                <input
                  type="text"
                  required
                  value={form.nome}
                  onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Tipo</label>
                <select
                  value={form.tipo}
                  onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="SQUADRA">Squadra</option>
                  <option value="CORSO">Corso</option>
                  <option value="ALTRO">Altro</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
                  Annulla
                </button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
                  {editing ? 'Salva' : 'Crea'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
