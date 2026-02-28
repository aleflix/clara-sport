import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Search, Trash2, X } from 'lucide-react'
import api from '../../../hooks/useApi'

interface BankTransfer {
  id: string
  fromWallet: string
  fromWalletNome: string
  toWallet: string
  toWalletNome: string
  importo: number
  data: string
  note: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

export default function BankTransfers() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ fromWallet: '', toWallet: '', importo: '', data: '', note: '' })

  const { data: transfers = [], isLoading } = useQuery({
    queryKey: ['bank-transfers'],
    queryFn: () => api.get<BankTransfer[]>('/api/bank-transfers').then(r => r.data),
  })

  const { data: wallets = [] } = useQuery<{ id: string; nome: string }[]>({
    queryKey: ['wallets'],
    queryFn: () => api.get('/api/wallets').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) => api.post('/api/bank-transfers', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-transfers'] })
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      toast.success('Giroconto creato')
      setShowModal(false)
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/bank-transfers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-transfers'] })
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      toast.success('Giroconto eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const openCreate = () => {
    setForm({ fromWallet: '', toWallet: '', importo: '', data: new Date().toISOString().split('T')[0], note: '' })
    setShowModal(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (form.fromWallet === form.toWallet) {
      toast.error('I wallet di origine e destinazione devono essere diversi')
      return
    }
    saveMutation.mutate(form)
  }

  const filtered = transfers.filter((t: BankTransfer) =>
    t.fromWalletNome?.toLowerCase().includes(search.toLowerCase()) ||
    t.toWalletNome?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Giroconti</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          <Plus className="w-4 h-4" /> Nuovo Giroconto
        </button>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" placeholder="Cerca giroconti..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Nessun giroconto trovato</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Da Wallet</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">A Wallet</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Importo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Note</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((t: BankTransfer) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-700">{new Date(t.data).toLocaleDateString('it-IT')}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{t.fromWalletNome}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{t.toWalletNome}</td>
                  <td className="px-6 py-4 text-sm font-medium text-blue-700">{formatCurrency(t.importo)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{t.note}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => { if (confirm('Eliminare questo giroconto?')) deleteMutation.mutate(t.id) }} className="text-gray-400 hover:text-red-600" title="Elimina">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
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
              <h2 className="text-lg font-semibold">Nuovo Giroconto</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Da Wallet</label>
                <select required value={form.fromWallet} onChange={e => setForm({ ...form, fromWallet: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500">
                  <option value="">Seleziona wallet</option>
                  {wallets.map((w: { id: string; nome: string }) => <option key={w.id} value={w.id}>{w.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">A Wallet</label>
                <select required value={form.toWallet} onChange={e => setForm({ ...form, toWallet: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500">
                  <option value="">Seleziona wallet</option>
                  {wallets.map((w: { id: string; nome: string }) => <option key={w.id} value={w.id}>{w.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Importo</label>
                <input type="number" step="0.01" required value={form.importo} onChange={e => setForm({ ...form, importo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
                <input type="date" required value={form.data} onChange={e => setForm({ ...form, data: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
                <textarea value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annulla</button>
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
