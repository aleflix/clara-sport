import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Search } from 'lucide-react'
import api from '../../../hooks/useApi'

interface Invoice {
  id: string
  numero: string
  importo: number
  data: string
  stato: string
  partner: string
  partnerNome: string
  descrizione: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

const STATI = ['Bozza', 'Ricevuta', 'Pagata', 'Scaduta', 'Annullata']

export default function InvoicesIncoming() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterStato, setFilterStato] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Invoice | null>(null)
  const [form, setForm] = useState({ importo: '', data: '', stato: 'Ricevuta', partner: '', descrizione: '' })

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices', 'PASSIVA'],
    queryFn: () => api.get('/invoices?tipo=PASSIVA').then(r => r.data),
  })

  const { data: partners = [] } = useQuery<{ id: string; nome: string }[]>({
    queryKey: ['partners'],
    queryFn: () => api.get('/partners').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) =>
      editing
        ? api.put(`/invoices/${editing.id}`, { ...data, tipo: 'PASSIVA' })
        : api.post('/invoices', { ...data, tipo: 'PASSIVA' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices', 'PASSIVA'] })
      toast.success(editing ? 'Fattura aggiornata' : 'Fattura creata')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices', 'PASSIVA'] })
      toast.success('Fattura eliminata')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ importo: '', data: new Date().toISOString().split('T')[0], stato: 'Ricevuta', partner: '', descrizione: '' })
    setShowModal(true)
  }

  const openEdit = (inv: Invoice) => {
    setEditing(inv)
    setForm({ importo: String(inv.importo), data: inv.data.split('T')[0], stato: inv.stato, partner: inv.partner, descrizione: inv.descrizione })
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

  const filtered = invoices.filter((inv: Invoice) => {
    const matchSearch = inv.numero?.toLowerCase().includes(search.toLowerCase()) || inv.partnerNome?.toLowerCase().includes(search.toLowerCase())
    const matchStato = !filterStato || inv.stato === filterStato
    return matchSearch && matchStato
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Fatture Passive</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-[#204798] text-white px-4 py-2 rounded-lg hover:bg-[#1a3c82]">
          <Plus className="w-4 h-4" /> Nuova Fattura
        </button>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Cerca fatture..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#204798] focus:border-transparent" />
        </div>
        <select value={filterStato} onChange={e => setFilterStato(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
          <option value="">Tutti gli stati</option>
          {STATI.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Caricamento...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Nessuna fattura trovata</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Numero</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Partner</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Importo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stato</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((inv: Invoice) => (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{inv.numero}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{inv.partnerNome}</td>
                  <td className="px-6 py-4 text-sm text-[#F5333F] font-medium">{formatCurrency(inv.importo)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{new Date(inv.data).toLocaleDateString('it-IT')}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      inv.stato === 'Pagata' ? 'bg-green-100 text-green-800' :
                      inv.stato === 'Scaduta' ? 'bg-red-100 text-red-800' :
                      inv.stato === 'Ricevuta' ? 'bg-[#204798]/10 text-[#204798]' :
                      inv.stato === 'Annullata' ? 'bg-gray-100 text-gray-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>{inv.stato}</span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => openEdit(inv)} className="text-[#204798] hover:text-[#204798]"><Edit className="w-4 h-4 inline" /></button>
                    <button onClick={() => { if (confirm('Eliminare questa fattura?')) deleteMutation.mutate(inv.id) }} className="text-[#F5333F] hover:text-red-800"><Trash2 className="w-4 h-4 inline" /></button>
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
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Modifica Fattura' : 'Nuova Fattura Passiva'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Partner</label>
                <select required value={form.partner} onChange={e => setForm({ ...form, partner: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]">
                  <option value="">Seleziona partner</option>
                  {partners.map((p: { id: string; nome: string }) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Importo (€)</label>
                <input type="number" step="0.01" required value={form.importo} onChange={e => setForm({ ...form, importo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
                <input type="date" required value={form.data} onChange={e => setForm({ ...form, data: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stato</label>
                <select value={form.stato} onChange={e => setForm({ ...form, stato: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]">
                  {STATI.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrizione</label>
                <textarea value={form.descrizione} onChange={e => setForm({ ...form, descrizione: e.target.value })} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annulla</button>
                <button type="submit" disabled={saveMutation.isPending} className="px-4 py-2 bg-[#204798] text-white rounded-lg hover:bg-[#1a3c82] disabled:opacity-50">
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
