import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Search } from 'lucide-react'
import api from '../../../hooks/useApi'

interface Discount {
  id: string
  nome: string
  importo: number | null
  percentuale: number | null
  descrizione: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

export default function Discounts() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Discount | null>(null)
  const [form, setForm] = useState({ nome: '', importo: '', percentuale: '', descrizione: '', tipoSconto: 'importo' as 'importo' | 'percentuale' })

  const { data: discounts = [], isLoading } = useQuery({
    queryKey: ['price-list', 'SCONTO'],
    queryFn: () => api.get('/api/price-list?tipo=SCONTO').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) =>
      editing
        ? api.put(`/api/price-list/${editing.id}`, { ...data, tipo: 'SCONTO' })
        : api.post('/api/price-list', { ...data, tipo: 'SCONTO' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price-list', 'SCONTO'] })
      toast.success(editing ? 'Sconto aggiornato' : 'Sconto creato')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/price-list/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price-list', 'SCONTO'] })
      toast.success('Sconto eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ nome: '', importo: '', percentuale: '', descrizione: '', tipoSconto: 'importo' })
    setShowModal(true)
  }

  const openEdit = (d: Discount) => {
    setEditing(d)
    setForm({
      nome: d.nome,
      importo: d.importo ? String(d.importo) : '',
      percentuale: d.percentuale ? String(d.percentuale) : '',
      descrizione: d.descrizione,
      tipoSconto: d.percentuale ? 'percentuale' : 'importo',
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditing(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  const filtered = discounts.filter((d: Discount) =>
    d.nome.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Sconti</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          <Plus className="w-4 h-4" /> Nuovo Sconto
        </button>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Cerca sconti..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Caricamento...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Nessuno sconto trovato</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Valore</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descrizione</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((d: Discount) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{d.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {d.percentuale ? `${d.percentuale}%` : d.importo ? formatCurrency(d.importo) : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">{d.descrizione}</td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => openEdit(d)} className="text-blue-600 hover:text-blue-800"><Edit className="w-4 h-4 inline" /></button>
                    <button onClick={() => { if (confirm('Eliminare questo sconto?')) deleteMutation.mutate(d.id) }} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4 inline" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Modifica Sconto' : 'Nuovo Sconto'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                <input type="text" required value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo Sconto</label>
                <select value={form.tipoSconto} onChange={e => setForm({ ...form, tipoSconto: e.target.value as 'importo' | 'percentuale' })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500">
                  <option value="importo">Importo fisso</option>
                  <option value="percentuale">Percentuale</option>
                </select>
              </div>
              {form.tipoSconto === 'importo' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Importo (€)</label>
                  <input type="number" step="0.01" value={form.importo} onChange={e => setForm({ ...form, importo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Percentuale (%)</label>
                  <input type="number" step="0.1" min="0" max="100" value={form.percentuale} onChange={e => setForm({ ...form, percentuale: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrizione</label>
                <textarea value={form.descrizione} onChange={e => setForm({ ...form, descrizione: e.target.value })} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annulla</button>
                <button type="submit" disabled={saveMutation.isPending} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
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
