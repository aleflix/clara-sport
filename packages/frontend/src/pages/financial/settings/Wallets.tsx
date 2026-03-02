import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Search } from 'lucide-react'
import api from '../../../hooks/useApi'

interface Wallet {
  id: string
  nome: string
  tipo: string
  saldoIniziale: number
  saldoAttuale: number
  iban: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

const TIPO_OPTIONS = ['Banca', 'Cassa', 'PayPal', 'ClaraPay']

export default function Wallets() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Wallet | null>(null)
  const [form, setForm] = useState({ nome: '', tipo: 'Banca', saldoIniziale: '', iban: '' })

  const { data: wallets = [], isLoading } = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api.get('/wallets').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) =>
      editing
        ? api.put(`/wallets/${editing.id}`, data)
        : api.post('/wallets', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      toast.success(editing ? 'Wallet aggiornato' : 'Wallet creato')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/wallets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      toast.success('Wallet eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ nome: '', tipo: 'Banca', saldoIniziale: '', iban: '' })
    setShowModal(true)
  }

  const openEdit = (w: Wallet) => {
    setEditing(w)
    setForm({ nome: w.nome, tipo: w.tipo, saldoIniziale: String(w.saldoIniziale), iban: w.iban })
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

  const filtered = wallets.filter((w: Wallet) =>
    w.nome.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Wallet</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-[#204798] text-white px-4 py-2 rounded-lg hover:bg-[#1a3c82]">
          <Plus className="w-4 h-4" /> Nuovo Wallet
        </button>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" placeholder="Cerca wallet..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#204798] focus:border-transparent" />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Caricamento...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Nessun wallet trovato</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((w: Wallet) => (
            <div key={w.id} className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900">{w.nome}</h3>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(w)} className="text-[#204798] hover:text-[#204798] p-1"><Edit className="w-4 h-4" /></button>
                  <button onClick={() => { if (confirm('Eliminare questo wallet?')) deleteMutation.mutate(w.id) }} className="text-[#F5333F] hover:text-red-800 p-1"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <span className="inline-block px-2 py-1 rounded-full text-xs font-medium bg-[#204798]/10 text-[#204798] mb-3">{w.tipo}</span>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Saldo Iniziale</span>
                  <span className="text-gray-700">{formatCurrency(w.saldoIniziale)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Saldo Attuale</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(w.saldoAttuale)}</span>
                </div>
                {w.iban && (
                  <div className="pt-2 border-t border-gray-100">
                    <span className="text-gray-500 text-xs">IBAN: {w.iban}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Modifica Wallet' : 'Nuovo Wallet'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                <input type="text" required value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]">
                  {TIPO_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Saldo Iniziale (€)</label>
                <input type="number" step="0.01" required value={form.saldoIniziale} onChange={e => setForm({ ...form, saldoIniziale: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">IBAN</label>
                <input type="text" value={form.iban} onChange={e => setForm({ ...form, iban: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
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
