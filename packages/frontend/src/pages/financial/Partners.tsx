import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Search, ArrowLeft } from 'lucide-react'
import api from '../../hooks/useApi'

interface Partner {
  id: string
  nome: string
  partitaIva: string
  codiceFiscale: string
  iban: string
  email: string
  telefono: string
  tipo: string
}

interface Movement {
  id: string
  data: string
  descrizione: string
  importo: number
  tipo: 'ENTRATA' | 'USCITA'
  stato: string
}

const TIPO_OPTIONS = ['Fornitore', 'Cliente', 'Entrambi']

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

export default function Partners() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterTipo, setFilterTipo] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Partner | null>(null)
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null)
  const [tab, setTab] = useState<'dettagli' | 'movimenti'>('dettagli')
  const [form, setForm] = useState({ nome: '', partitaIva: '', codiceFiscale: '', iban: '', email: '', telefono: '', tipo: 'Fornitore' })

  const { data: partners = [], isLoading } = useQuery({
    queryKey: ['partners'],
    queryFn: () => api.get('/partners').then(r => r.data),
  })

  const { data: movements = [], isLoading: movementsLoading } = useQuery({
    queryKey: ['partner-movements', selectedPartner?.id],
    queryFn: () => api.get<Movement[]>(`/partners/${selectedPartner!.id}/movements`).then(r => r.data),
    enabled: !!selectedPartner && tab === 'movimenti',
  })

  const saveMutation = useMutation({
    mutationFn: (data: typeof form) =>
      editing
        ? api.put(`/partners/${editing.id}`, data)
        : api.post('/partners', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] })
      toast.success(editing ? 'Partner aggiornato' : 'Partner creato')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/partners/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] })
      toast.success('Partner eliminato')
      if (selectedPartner) setSelectedPartner(null)
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ nome: '', partitaIva: '', codiceFiscale: '', iban: '', email: '', telefono: '', tipo: 'Fornitore' })
    setShowModal(true)
  }

  const openEdit = (p: Partner) => {
    setEditing(p)
    setForm({ nome: p.nome, partitaIva: p.partitaIva, codiceFiscale: p.codiceFiscale, iban: p.iban, email: p.email, telefono: p.telefono, tipo: p.tipo })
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

  const openPartnerDetail = (p: Partner) => {
    setSelectedPartner(p)
    setTab('dettagli')
  }

  const filtered = partners.filter((p: Partner) => {
    const matchSearch = p.nome.toLowerCase().includes(search.toLowerCase()) || p.email.toLowerCase().includes(search.toLowerCase())
    const matchTipo = !filterTipo || p.tipo === filterTipo
    return matchSearch && matchTipo
  })

  if (selectedPartner) {
    return (
      <div className="p-6">
        <button onClick={() => setSelectedPartner(null)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="w-4 h-4" /> Torna alla lista
        </button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{selectedPartner.nome}</h1>
            <span className={`inline-flex mt-1 px-2 py-1 rounded-full text-xs font-medium ${
              selectedPartner.tipo === 'Fornitore' ? 'bg-orange-100 text-orange-800' :
              selectedPartner.tipo === 'Cliente' ? 'bg-green-100 text-green-800' :
              'bg-purple-100 text-purple-800'
            }`}>{selectedPartner.tipo}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => openEdit(selectedPartner)} className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">
              <Edit className="w-4 h-4" /> Modifica
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-gray-300 p-1 w-fit mb-6">
          <button onClick={() => setTab('dettagli')} className={`rounded-md px-4 py-1.5 text-sm ${tab === 'dettagli' ? 'bg-[#204798] text-white' : 'hover:bg-gray-100'}`}>
            Dettagli
          </button>
          <button onClick={() => setTab('movimenti')} className={`rounded-md px-4 py-1.5 text-sm ${tab === 'movimenti' ? 'bg-[#204798] text-white' : 'hover:bg-gray-100'}`}>
            Movimenti
          </button>
        </div>

        {tab === 'dettagli' ? (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">P.IVA</p>
                <p className="text-sm text-gray-900 mt-1">{selectedPartner.partitaIva || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">Codice Fiscale</p>
                <p className="text-sm text-gray-900 mt-1">{selectedPartner.codiceFiscale || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">IBAN</p>
                <p className="text-sm text-gray-900 mt-1 font-mono">{selectedPartner.iban || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">Email</p>
                <p className="text-sm text-gray-900 mt-1">{selectedPartner.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">Telefono</p>
                <p className="text-sm text-gray-900 mt-1">{selectedPartner.telefono || '—'}</p>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {movementsLoading ? (
              <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
            ) : movements.length === 0 ? (
              <div className="text-center py-12 text-gray-500">Nessun movimento trovato per questo partner</div>
            ) : (
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descrizione</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Importo</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stato</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {movements.map((m: Movement) => (
                      <tr key={m.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-700">{new Date(m.data).toLocaleDateString('it-IT')}</td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{m.descrizione}</td>
                        <td className={`px-6 py-4 text-sm font-medium ${m.tipo === 'ENTRATA' ? 'text-green-700' : 'text-[#F5333F]'}`}>
                          {m.tipo === 'ENTRATA' ? '+' : '-'}{formatCurrency(m.importo)}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${m.tipo === 'ENTRATA' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {m.tipo === 'ENTRATA' ? 'Entrata' : 'Uscita'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            m.stato === 'Pagato' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>{m.stato}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-lg">
              <h2 className="text-lg font-semibold mb-4">Modifica Partner</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                    <input type="text" required value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">P.IVA</label>
                    <input type="text" value={form.partitaIva} onChange={e => setForm({ ...form, partitaIva: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Codice Fiscale</label>
                    <input type="text" value={form.codiceFiscale} onChange={e => setForm({ ...form, codiceFiscale: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">IBAN</label>
                    <input type="text" value={form.iban} onChange={e => setForm({ ...form, iban: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Telefono</label>
                    <input type="text" value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                    <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]">
                      {TIPO_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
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

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Partner</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-[#204798] text-white px-4 py-2 rounded-lg hover:bg-[#1a3c82]">
          <Plus className="w-4 h-4" /> Nuovo Partner
        </button>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cerca per nome o email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#204798] focus:border-transparent"
          />
        </div>
        <select value={filterTipo} onChange={e => setFilterTipo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]">
          <option value="">Tutti i tipi</option>
          {TIPO_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Nessun partner trovato</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">P.IVA</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Telefono</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((p: Partner) => (
                <tr key={p.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => openPartnerDetail(p)}>
                  <td className="px-6 py-4 text-sm font-medium text-[#204798] hover:text-[#204798]">{p.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{p.partitaIva}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{p.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{p.telefono}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      p.tipo === 'Fornitore' ? 'bg-orange-100 text-orange-800' :
                      p.tipo === 'Cliente' ? 'bg-green-100 text-green-800' :
                      'bg-purple-100 text-purple-800'
                    }`}>{p.tipo}</span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2" onClick={e => e.stopPropagation()}>
                    <button onClick={() => openEdit(p)} className="text-[#204798] hover:text-[#204798]"><Edit className="w-4 h-4 inline" /></button>
                    <button onClick={() => { if (confirm('Eliminare questo partner?')) deleteMutation.mutate(p.id) }} className="text-[#F5333F] hover:text-red-800"><Trash2 className="w-4 h-4 inline" /></button>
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
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Modifica Partner' : 'Nuovo Partner'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                  <input type="text" required value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">P.IVA</label>
                  <input type="text" value={form.partitaIva} onChange={e => setForm({ ...form, partitaIva: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Codice Fiscale</label>
                  <input type="text" value={form.codiceFiscale} onChange={e => setForm({ ...form, codiceFiscale: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">IBAN</label>
                  <input type="text" value={form.iban} onChange={e => setForm({ ...form, iban: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefono</label>
                  <input type="text" value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#204798]">
                    {TIPO_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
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
