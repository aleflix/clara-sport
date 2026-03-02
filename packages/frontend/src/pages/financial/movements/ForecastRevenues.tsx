import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Search, Filter, Plus, X } from 'lucide-react'
import api from '../../../hooks/useApi'

interface ForecastRevenue {
  id: string
  atletaNome: string
  importo: number
  scadenza: string
  stato: string
  descrizione: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

const STATI = ['Da pagare', 'Pagato', 'In ritardo', 'Parziale']

export default function ForecastRevenues() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterStato, setFilterStato] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ atletaNome: '', importo: '', scadenza: '', descrizione: '' })

  const queryParams = new URLSearchParams({ tipo: 'ENTRATA' })
  if (filterStato) queryParams.set('stato', filterStato)
  if (dateFrom) queryParams.set('dataFrom', dateFrom)
  if (dateTo) queryParams.set('dataTo', dateTo)

  const { data: revenues = [], isLoading } = useQuery({
    queryKey: ['forecast-revenues', filterStato, dateFrom, dateTo],
    queryFn: () => api.get<ForecastRevenue[]>(`/forecast-revenues?${queryParams.toString()}`).then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) => api.post('/forecast-revenues', { ...data, tipo: 'ENTRATA' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forecast-revenues'] })
      toast.success('Previsione entrata creata')
      setShowModal(false)
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const filtered = revenues.filter((r: ForecastRevenue) =>
    r.atletaNome?.toLowerCase().includes(search.toLowerCase())
  )

  const totale = filtered.reduce((sum: number, r: ForecastRevenue) => sum + r.importo, 0)
  const daPagare = filtered.filter((r: ForecastRevenue) => r.stato !== 'Pagato').reduce((sum: number, r: ForecastRevenue) => sum + r.importo, 0)

  const openCreate = () => {
    setForm({ atletaNome: '', importo: '', scadenza: new Date().toISOString().split('T')[0], descrizione: '' })
    setShowModal(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Previsione Entrate</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-[#204798] text-white px-4 py-2 rounded-lg hover:bg-[#1a3c82]">
          <Plus className="w-4 h-4" /> Nuova Previsione
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="text-sm text-green-600 font-medium">Totale Previsto</div>
          <div className="text-2xl font-bold text-green-700">{formatCurrency(totale)}</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="text-sm text-yellow-600 font-medium">Da Incassare</div>
          <div className="text-2xl font-bold text-yellow-700">{formatCurrency(daPagare)}</div>
        </div>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Cerca per atleta..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#204798] focus:border-transparent" />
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
        <div className="text-center py-12 text-gray-500">Nessuna previsione di entrata trovata</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Atleta</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Importo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Scadenza</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((r: ForecastRevenue) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{r.atletaNome}</td>
                  <td className="px-6 py-4 text-sm text-green-700 font-medium">{formatCurrency(r.importo)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{new Date(r.scadenza).toLocaleDateString('it-IT')}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      r.stato === 'Pagato' ? 'bg-green-100 text-green-800' :
                      r.stato === 'In ritardo' ? 'bg-red-100 text-red-800' :
                      r.stato === 'Parziale' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>{r.stato}</span>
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
              <h2 className="text-lg font-semibold">Nuova Previsione Entrata</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Atleta / Descrizione</label>
                <input type="text" required value={form.atletaNome} onChange={e => setForm({ ...form, atletaNome: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Importo</label>
                <input type="number" step="0.01" required value={form.importo} onChange={e => setForm({ ...form, importo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Scadenza</label>
                <input type="date" required value={form.scadenza} onChange={e => setForm({ ...form, scadenza: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrizione</label>
                <textarea value={form.descrizione} onChange={e => setForm({ ...form, descrizione: e.target.value })} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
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
