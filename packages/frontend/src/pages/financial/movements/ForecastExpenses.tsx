import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Search, Filter, Plus, X } from 'lucide-react'
import api from '../../../hooks/useApi'

interface ForecastExpense {
  id: string
  descrizione: string
  importo: number
  scadenza: string
  stato: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

const STATI = ['Da pagare', 'Pagato', 'In ritardo', 'Parziale']

export default function ForecastExpenses() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterStato, setFilterStato] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ descrizione: '', importo: '', scadenza: '' })

  const queryParams = new URLSearchParams({ tipo: 'USCITA' })
  if (filterStato) queryParams.set('stato', filterStato)
  if (dateFrom) queryParams.set('dataFrom', dateFrom)
  if (dateTo) queryParams.set('dataTo', dateTo)

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['forecast-expenses', filterStato, dateFrom, dateTo],
    queryFn: () => api.get<ForecastExpense[]>(`/forecast-expenses?${queryParams.toString()}`).then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) => api.post('/forecast-expenses', { ...data, tipo: 'USCITA' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forecast-expenses'] })
      toast.success('Previsione uscita creata')
      setShowModal(false)
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const filtered = expenses.filter((e: ForecastExpense) =>
    e.descrizione?.toLowerCase().includes(search.toLowerCase())
  )

  const totale = filtered.reduce((sum: number, e: ForecastExpense) => sum + e.importo, 0)
  const daPagare = filtered.filter((e: ForecastExpense) => e.stato !== 'Pagato').reduce((sum: number, e: ForecastExpense) => sum + e.importo, 0)

  const openCreate = () => {
    setForm({ descrizione: '', importo: '', scadenza: new Date().toISOString().split('T')[0] })
    setShowModal(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Previsione Uscite</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-[#204798] text-white px-4 py-2 rounded-lg hover:bg-[#1a3c82]">
          <Plus className="w-4 h-4" /> Nuova Previsione
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="text-sm text-[#F5333F] font-medium">Totale Previsto</div>
          <div className="text-2xl font-bold text-[#F5333F]">{formatCurrency(totale)}</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="text-sm text-yellow-600 font-medium">Da Pagare</div>
          <div className="text-2xl font-bold text-yellow-700">{formatCurrency(daPagare)}</div>
        </div>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Cerca per descrizione..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#204798] focus:border-transparent" />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-2 px-4 py-2 border rounded-lg ${showFilters ? 'bg-[#204798]/5 border-[#204798]/50' : 'border-gray-300 hover:bg-gray-50'}`}>
          <Filter className="w-4 h-4" /> Filtri
        </button>
      </div>

      {showFilters && (
        <div className="grid grid-cols-3 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
          <select value={filterStato} onChange={e => setFilterStato(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2">
            <option value="">Tutti gli stati</option>
            {STATI.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2" />
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2" />
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Nessuna previsione di uscita trovata</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descrizione</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Importo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Scadenza</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((e: ForecastExpense) => (
                <tr key={e.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{e.descrizione}</td>
                  <td className="px-6 py-4 text-sm text-[#F5333F] font-medium">{formatCurrency(e.importo)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{new Date(e.scadenza).toLocaleDateString('it-IT')}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      e.stato === 'Pagato' ? 'bg-green-100 text-green-800' :
                      e.stato === 'In ritardo' ? 'bg-red-100 text-red-800' :
                      e.stato === 'Parziale' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>{e.stato}</span>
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Nuova Previsione Uscita</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrizione</label>
                <input type="text" required value={form.descrizione} onChange={e => setForm({ ...form, descrizione: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Importo</label>
                <input type="number" step="0.01" required value={form.importo} onChange={e => setForm({ ...form, importo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Scadenza</label>
                <input type="date" required value={form.scadenza} onChange={e => setForm({ ...form, scadenza: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annulla</button>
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
