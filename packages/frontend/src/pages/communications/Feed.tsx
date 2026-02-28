import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, X, Eye, EyeOff } from 'lucide-react'
import api from '../../hooks/useApi'

interface Post {
  id: string
  titolo: string
  contenuto: string
  stato: 'pubblicato' | 'bozza'
  dataCreazione: string
  dataPubblicazione: string
  groupIds?: string[] | null
}

interface PostForm {
  titolo: string
  contenuto: string
  stato: 'pubblicato' | 'bozza'
  groupIds: string[] | null
}

export default function Feed() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'pubblicato' | 'bozza'>('pubblicato')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Post | null>(null)
  const [form, setForm] = useState<PostForm>({ titolo: '', contenuto: '', stato: 'bozza', groupIds: null })
  const [destinatari, setDestinatari] = useState<'tutti' | 'gruppi'>('tutti')

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['posts'],
    queryFn: () => api.get<Post[]>('/api/posts').then(r => r.data),
  })

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: () => api.get<{ id: string; nome: string }[]>('/api/groups').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: PostForm) =>
      editing ? api.put(`/api/posts/${editing.id}`, data) : api.post('/api/posts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
      toast.success(editing ? 'Post aggiornato' : 'Post creato')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/posts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
      toast.success('Post eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() =>
    posts.filter(p =>
      p.stato === tab &&
      (!search || p.titolo.toLowerCase().includes(search.toLowerCase()))
    ), [posts, tab, search])

  function openCreate() {
    setEditing(null)
    setForm({ titolo: '', contenuto: '', stato: 'bozza', groupIds: null })
    setDestinatari('tutti')
    setModalOpen(true)
  }

  function openEdit(post: Post) {
    setEditing(post)
    setForm({ titolo: post.titolo, contenuto: post.contenuto, stato: post.stato, groupIds: post.groupIds || null })
    setDestinatari(post.groupIds && post.groupIds.length > 0 ? 'gruppi' : 'tutti')
    setModalOpen(true)
  }

  function closeModal() { setModalOpen(false); setEditing(null) }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload: PostForm = {
      ...form,
      groupIds: destinatari === 'tutti' ? null : form.groupIds,
    }
    saveMutation.mutate(payload)
  }

  function toggleGroup(groupId: string) {
    setForm(f => {
      const current = f.groupIds || []
      const updated = current.includes(groupId)
        ? current.filter(id => id !== groupId)
        : [...current, groupId]
      return { ...f, groupIds: updated }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Feed</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuovo Post
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex rounded-lg border border-gray-300 p-1">
          <button onClick={() => setTab('pubblicato')} className={`flex items-center gap-1 rounded-md px-3 py-1 text-sm ${tab === 'pubblicato' ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}`}>
            <Eye className="h-4 w-4" /> Pubblicati
          </button>
          <button onClick={() => setTab('bozza')} className={`flex items-center gap-1 rounded-md px-3 py-1 text-sm ${tab === 'bozza' ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}`}>
            <EyeOff className="h-4 w-4" /> Bozze
          </button>
        </div>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Cerca post..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">
          {tab === 'pubblicato' ? 'Nessun post pubblicato' : 'Nessuna bozza'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(post => (
            <div key={post.id} className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-gray-900">{post.titolo}</h3>
                  <p className="mt-1 text-sm text-gray-600 line-clamp-2">{post.contenuto}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <p className="text-xs text-gray-400">
                      {new Date(post.dataCreazione).toLocaleDateString('it-IT')}
                    </p>
                    {post.groupIds && post.groupIds.length > 0 ? (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                        {post.groupIds.length} {post.groupIds.length === 1 ? 'gruppo' : 'gruppi'}
                      </span>
                    ) : (
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">Tutti</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button onClick={() => openEdit(post)} className="text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => { if (confirm(`Eliminare "${post.titolo}"?`)) deleteMutation.mutate(post.id) }} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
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
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Post' : 'Nuovo Post'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Titolo</label>
                <input type="text" required value={form.titolo} onChange={e => setForm(f => ({ ...f, titolo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Contenuto</label>
                <textarea value={form.contenuto} onChange={e => setForm(f => ({ ...f, contenuto: e.target.value }))} rows={6} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Destinatari</label>
                <select
                  value={destinatari}
                  onChange={e => {
                    const val = e.target.value as 'tutti' | 'gruppi'
                    setDestinatari(val)
                    if (val === 'tutti') setForm(f => ({ ...f, groupIds: null }))
                    else setForm(f => ({ ...f, groupIds: f.groupIds || [] }))
                  }}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="tutti">Tutti</option>
                  <option value="gruppi">Seleziona gruppi</option>
                </select>
                {destinatari === 'gruppi' && (
                  <div className="mt-2 max-h-32 overflow-y-auto rounded-lg border border-gray-300 p-2">
                    {groups.length === 0 ? (
                      <p className="text-sm text-gray-400 italic">Nessun gruppo disponibile</p>
                    ) : (
                      groups.map(g => (
                        <label key={g.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-gray-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={(form.groupIds || []).includes(g.id)}
                            onChange={() => toggleGroup(g.id)}
                            className="rounded border-gray-300 text-blue-600"
                          />
                          {g.nome}
                        </label>
                      ))
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Stato</label>
                <select value={form.stato} onChange={e => setForm(f => ({ ...f, stato: e.target.value as PostForm['stato'] }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                  <option value="bozza">Bozza</option>
                  <option value="pubblicato">Pubblicato</option>
                </select>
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
