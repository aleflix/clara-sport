import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Search, Download, Filter } from 'lucide-react'
import api from '../../../hooks/useApi'

interface Transaction {
  id: string
  importo: number
  tipo: 'Entrata' | 'Uscita'
  causale: string
  metodoPagamento: string
  data: string
  wallet: string
  descrizione: string
}

interface Summary {
  totaleEntrate: number
  totaleUscite: number
  saldo: number
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

const METODI_PAGAMENTO = ['Contanti', 'Bonifico', 'Carta', 'PayPal', 'GoleePay', 'Altro']

export default function Transactions() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterTipo, setFilterTipo] = useState('')
  const [filterMetodo, setFilterMetodo] = useState('')
  const [filterCausale, setFilterCausale] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [form, setForm] = useState({ importo: '', tipo: 'Entrata', causale: '', metodoPagamento: 'Contanti', data: '', wallet: '', descrizione: '' })

  const queryParams = new URLSearchParams()
  if (filterTipo) queryParams.set('tipo', filterTipo)
  if (filterMetodo) queryParams.set('metodo', filterMetodo)
  if (filterCausale) queryParams.set('causale', filterCausale)
  if (dateFrom) queryParams.set('dataFrom', dateFrom)
  if (dateTo) queryParams.set('dataTo', dateTo)

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions', filterTipo, filterMetodo, filterCausale, dateFrom, dateTo],
    queryFn: () => api.get(`/api/transactions?${queryParams.toString()}`).then(r => r.data),
  })

  const { data: summary } = useQuery<Summary>({
    queryKey: ['transactions-summary', filterTipo, filterMetodo, filterCausale, dateFrom, dateTo],
    queryFn: () => api.get(`/api/transactions/summary?${queryParams.toString()}`).then(r => r.data),
  })

  const { data: causali = [] } = useQuery<string[]>({
    queryKey: ['causali'],
    queryFn: () => api.get('/api/wallets/causali').then(r => r.data),
  })

  const { data: wallets = [] } = useQuery<{ id: string; nome: string }[]>({
    queryKey: ['wallets'],
    queryFn: () => api.get('/api/wallets').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) =>
      editing
        ? api.put(`/api/transactions/${editing.id}`, data)
        : api.post('/api/transactions', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['transactions-summary'] })
      toast.success(editing ? 'Movimento aggiornato' : 'Movimento creato')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/transactions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['transactions-summary'] })
      toast.success('Movimento eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ importo: '', tipo: 'Entrata', causale: '', metodoPagamento: 'Contanti', data: new Date().toISOString().split('T')[0], wallet: '', descrizione: '' })
    setShowModal(true)
  }

  const openEdit = (t: Transaction) => {
    setEditing(t)
    setForm({ importo: String(t.importo), tipo: t.tipo, causale: t.causale, metodoPagamento: t.metodoPagamento, data: t.data.split('T')[0], wallet: t.wallet, descrizione: t.descrizione })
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

  const handleExport = async () => {
    try {
      const res = await api.get(`/api/transactions/export?${queryParams.toString()}`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'movimenti.csv')
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      toast.error('Errore nell\'esportazione')
    }
  }

  const filtered = transactions.filter((t: Transaction) =>
    t.descrizione?.toLowerCase().includes(search.toLowerCase()) || t.causale?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Movimenti</h1>
        <div className="flex gap-2">
          <button onClick={handleExport} className="flex items-center gap-2 border border-gray-300 px-4 py-2 rounded-lg hover:bg-gray-50">
            <Download className="w-4 h-4" /> Esporta
          </button>
          <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Nuovo Movimento
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="text-sm text-green-600 font-medium">Totale Entrate</div>
            <div className="text-2xl font-bold text-green-700">{formatCurrency(summary.totaleEntrate)}</div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="text-sm text-red-600 font-medium">Totale Uscite</div>
            <div className="text-2xl font-bold text-red-700">{formatCurrency(summary.totaleUscite)}</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="text-sm text-blue-600 font-medium">Saldo</div>
            <div className="text-2xl font-bold text-blue-700">{formatCurrency(summary.saldo)}</div>
          </div>
        </div>
      )}

      <div className="flex gap-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Cerca movimenti..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-2 px-4 py-2 border rounded-lg ${showFilters ? 'bg-blue-50 border-blue-300' : 'border-gray-300 hover:bg-gray-50'}`}>
          <Filter className="w-4 h-4" /> Filtri
        </button>
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
          <select value={filterTipo} onChange={e => setFilterTipo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
            <option value="">Tutti i tipi</option>
            <option value="Entrata">Entrata</option>
            <option value="Uscita">Uscita</option>
          </select>
          <select value={filterMetodo} onChange={e => setFilterMetodo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
            <option value="">Tutti i metodi</option>
            {METODI_PAGAMENTO.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={filterCausale} onChange={e => setFilterCausale(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
            <option value="">Tutte le causali</option>
            {causali.map((c: string) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2" placeholder="Da" />
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2" placeholder="A" />
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Caricamento...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Nessun movimento trovato</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Importo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Causale</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Metodo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Wallet</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((t: Transaction) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-700">{new Date(t.data).toLocaleDateString('it-IT')}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${t.tipo === 'Entrata' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{t.tipo}</span>
                  </td>
                  <td className={`px-6 py-4 text-sm font-medium ${t.tipo === 'Entrata' ? 'text-green-700' : 'text-red-700'}`}>{t.tipo === 'Entrata' ? '+' : '-'}{formatCurrency(t.importo)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{t.causale}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{t.metodoPagamento}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{t.wallet}</td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => openEdit(t)} className="text-blue-600 hover:text-blue-800"><Edit className="w-4 h-4 inline" /></button>
                    <button onClick={() => { if (confirm('Eliminare questo movimento?')) deleteMutation.mutate(t.id) }} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4 inline" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Modifica Movimento' : 'Nuovo Movimento'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Importo (€)</label>
                  <input type="number" step="0.01" required value={form.importo} onChange={e => setForm({ ...form, importo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select required value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500">
                    <option value="Entrata">Entrata</option>
                    <option value="Uscita">Uscita</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
                  <input type="date" required value={form.data} onChange={e => setForm({ ...form, data: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Metodo Pagamento</label>
                  <select value={form.metodoPagamento} onChange={e => setForm({ ...form, metodoPagamento: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500">
                    {METODI_PAGAMENTO.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Causale</label>
                  <input type="text" value={form.causale} onChange={e => setForm({ ...form, causale: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Wallet</label>
                  <select value={form.wallet} onChange={e => setForm({ ...form, wallet: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleziona wallet</option>
                    {wallets.map((w: { id: string; nome: string }) => <option key={w.id} value={w.id}>{w.nome}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrizione</label>
                <textarea value={form.descrizione} onChange={e => setForm({ ...form, descrizione: e.target.value })} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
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
