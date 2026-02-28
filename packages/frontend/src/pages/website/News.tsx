import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, X } from 'lucide-react'
import api from '../../hooks/useApi'

interface NewsArticle {
  id: string
  titolo: string
  contenuto: string
  dataPubblicazione: string
  stato: string
}

interface NewsForm {
  titolo: string
  contenuto: string
  dataPubblicazione: string
  stato: string
  web: boolean
}

export default function News() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<NewsArticle | null>(null)
  const [form, setForm] = useState<NewsForm>({ titolo: '', contenuto: '', dataPubblicazione: '', stato: 'bozza', web: true })

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ['posts', 'web'],
    queryFn: () => api.get<NewsArticle[]>('/api/posts?web=true').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: NewsForm) =>
      editing ? api.put(`/api/posts/${editing.id}`, data) : api.post('/api/posts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts', 'web'] })
      toast.success(editing ? 'Articolo aggiornato' : 'Articolo creato')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/posts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts', 'web'] })
      toast.success('Articolo eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() =>
    articles.filter(a => a.titolo.toLowerCase().includes(search.toLowerCase())),
    [articles, search])

  function openCreate() {
    setEditing(null)
    setForm({ titolo: '', contenuto: '', dataPubblicazione: '', stato: 'bozza', web: true })
    setModalOpen(true)
  }

  function openEdit(article: NewsArticle) {
    setEditing(article)
    setForm({ titolo: article.titolo, contenuto: article.contenuto, dataPubblicazione: article.dataPubblicazione, stato: article.stato, web: true })
    setModalOpen(true)
  }

  function closeModal() { setModalOpen(false); setEditing(null) }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">News</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuovo Articolo
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Cerca articolo..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun articolo trovato</div>
      ) : (
        <div className="space-y-4">
          {filtered.map(article => (
            <div key={article.id} className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-gray-900">{article.titolo}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${article.stato === 'pubblicato' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                      {article.stato === 'pubblicato' ? 'Pubblicato' : 'Bozza'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600 line-clamp-2">{article.contenuto}</p>
                  <p className="mt-2 text-xs text-gray-400">
                    {article.dataPubblicazione ? new Date(article.dataPubblicazione).toLocaleDateString('it-IT') : 'Non pubblicato'}
                  </p>
                </div>
                <div className="flex gap-2 ml-4">
                  <button onClick={() => openEdit(article)} className="text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => { if (confirm(`Eliminare "${article.titolo}"?`)) deleteMutation.mutate(article.id) }} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Articolo' : 'Nuovo Articolo'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Titolo</label>
                <input type="text" required value={form.titolo} onChange={e => setForm(f => ({ ...f, titolo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Contenuto</label>
                <textarea value={form.contenuto} onChange={e => setForm(f => ({ ...f, contenuto: e.target.value }))} rows={8} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Data Pubblicazione</label>
                  <input type="date" value={form.dataPubblicazione} onChange={e => setForm(f => ({ ...f, dataPubblicazione: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Stato</label>
                  <select value={form.stato} onChange={e => setForm(f => ({ ...f, stato: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                    <option value="bozza">Bozza</option>
                    <option value="pubblicato">Pubblicato</option>
                  </select>
                </div>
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
