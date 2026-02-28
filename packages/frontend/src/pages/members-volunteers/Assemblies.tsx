import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, X, FileText } from 'lucide-react'
import api from '../../hooks/useApi'

interface Assembly {
  id: string
  tipo: string
  data: string
  luogo: string
  ordineGiorno: string
  presenze: number
  verbale: string
}

interface AssemblyForm {
  tipo: string
  data: string
  luogo: string
  ordineGiorno: string
  presenze: string
  verbale: string
}

const TIPI_ASSEMBLEA = ['Ordinaria', 'Straordinaria', 'Consiglio Direttivo']

export default function Assemblies() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Assembly | null>(null)
  const [form, setForm] = useState<AssemblyForm>({ tipo: TIPI_ASSEMBLEA[0], data: '', luogo: '', ordineGiorno: '', presenze: '0', verbale: '' })

  const { data: assemblies = [], isLoading } = useQuery({
    queryKey: ['assemblies'],
    queryFn: () => api.get<Assembly[]>('/api/assemblies').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: AssemblyForm) =>
      editing ? api.put(`/api/assemblies/${editing.id}`, data) : api.post('/api/assemblies', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assemblies'] })
      toast.success(editing ? 'Assemblea aggiornata' : 'Assemblea creata')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/assemblies/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assemblies'] })
      toast.success('Assemblea eliminata')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() =>
    assemblies.filter(a =>
      a.tipo.toLowerCase().includes(search.toLowerCase()) ||
      a.luogo.toLowerCase().includes(search.toLowerCase())
    ), [assemblies, search])

  function openCreate() {
    setEditing(null)
    setForm({ tipo: TIPI_ASSEMBLEA[0], data: '', luogo: '', ordineGiorno: '', presenze: '0', verbale: '' })
    setModalOpen(true)
  }

  function openEdit(a: Assembly) {
    setEditing(a)
    setForm({ tipo: a.tipo, data: a.data, luogo: a.luogo, ordineGiorno: a.ordineGiorno, presenze: String(a.presenze), verbale: a.verbale || '' })
    setModalOpen(true)
  }

  function closeModal() { setModalOpen(false); setEditing(null) }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  function downloadVerbale(assembly: Assembly) {
    const content = `
      <html>
        <head><title>Verbale - ${assembly.tipo} del ${assembly.data ? new Date(assembly.data).toLocaleDateString('it-IT') : ''}</title>
        <style>body{font-family:Arial,sans-serif;padding:40px;line-height:1.6}h1{font-size:20px;border-bottom:2px solid #333;padding-bottom:10px}h2{font-size:16px;margin-top:20px}.info{margin:10px 0}.content{margin-top:20px;white-space:pre-wrap}</style>
        </head>
        <body>
          <h1>Verbale Assemblea ${assembly.tipo}</h1>
          <div class="info"><strong>Data:</strong> ${assembly.data ? new Date(assembly.data).toLocaleDateString('it-IT') : '—'}</div>
          <div class="info"><strong>Luogo:</strong> ${assembly.luogo || '—'}</div>
          <div class="info"><strong>Presenze:</strong> ${assembly.presenze}</div>
          <h2>Ordine del Giorno</h2>
          <div class="content">${assembly.ordineGiorno || '—'}</div>
          <h2>Verbale</h2>
          <div class="content">${assembly.verbale || '—'}</div>
        </body>
      </html>
    `
    const blob = new Blob([content], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const printWindow = window.open(url, '_blank')
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print()
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Assemblee</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuova Assemblea
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Cerca assemblea..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessuna assemblea trovata</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Tipo</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Data</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Luogo</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Ordine del Giorno</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Presenze</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Verbale</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{a.tipo}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{a.data ? new Date(a.data).toLocaleDateString('it-IT') : '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{a.luogo}</td>
                  <td className="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">{a.ordineGiorno}</td>
                  <td className="px-6 py-4 text-center text-sm text-gray-700">{a.presenze}</td>
                  <td className="px-6 py-4 text-center">
                    {a.verbale ? (
                      <button onClick={() => downloadVerbale(a)} className="text-blue-600 hover:text-blue-800" title="Scarica verbale PDF">
                        <FileText className="h-4 w-4 inline" />
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openEdit(a)} className="mr-2 text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => { if (confirm('Eliminare questa assemblea?')) deleteMutation.mutate(a.id) }} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Assemblea' : 'Nuova Assemblea'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Tipo</label>
                <select value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                  {TIPI_ASSEMBLEA.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Data</label>
                <input type="date" required value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Luogo</label>
                <input type="text" value={form.luogo} onChange={e => setForm(f => ({ ...f, luogo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Ordine del Giorno</label>
                <textarea value={form.ordineGiorno} onChange={e => setForm(f => ({ ...f, ordineGiorno: e.target.value }))} rows={4} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Presenze</label>
                <input type="number" value={form.presenze} onChange={e => setForm(f => ({ ...f, presenze: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Verbale</label>
                <textarea value={form.verbale} onChange={e => setForm(f => ({ ...f, verbale: e.target.value }))} rows={6} placeholder="Inserisci il testo del verbale..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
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
