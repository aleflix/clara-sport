import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, X, Upload, ExternalLink } from 'lucide-react'
import api from '../../hooks/useApi'

interface Sponsor {
  id: string
  nome: string
  logo: string
  link: string
}

interface SponsorForm {
  nome: string
  logo: string
  link: string
}

export default function Sponsors() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Sponsor | null>(null)
  const [form, setForm] = useState<SponsorForm>({ nome: '', logo: '', link: '' })

  const { data: sponsors = [], isLoading } = useQuery({
    queryKey: ['sponsors'],
    queryFn: () => api.get<Sponsor[]>('/api/organizations/current/sponsors').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: SponsorForm) =>
      editing
        ? api.put(`/api/organizations/current/sponsors/${editing.id}`, data)
        : api.post('/api/organizations/current/sponsors', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sponsors'] })
      toast.success(editing ? 'Sponsor aggiornato' : 'Sponsor aggiunto')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/organizations/current/sponsors/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sponsors'] })
      toast.success('Sponsor eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filtered = useMemo(() =>
    sponsors.filter(s => s.nome.toLowerCase().includes(search.toLowerCase())),
    [sponsors, search])

  function openCreate() {
    setEditing(null)
    setForm({ nome: '', logo: '', link: '' })
    setModalOpen(true)
  }

  function openEdit(sponsor: Sponsor) {
    setEditing(sponsor)
    setForm({ nome: sponsor.nome, logo: sponsor.logo, link: sponsor.link })
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onloadend = () => setForm(f => ({ ...f, logo: reader.result as string }))
    reader.readAsDataURL(file)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Sponsor</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Nuovo Sponsor
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Cerca sponsor..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">
          Nessuno sponsor trovato
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(sponsor => (
            <div key={sponsor.id} className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="mb-3 flex h-24 items-center justify-center rounded-lg bg-gray-50">
                {sponsor.logo ? (
                  <img src={sponsor.logo} alt={sponsor.nome} className="max-h-20 object-contain" />
                ) : (
                  <span className="text-2xl font-bold text-gray-300">{sponsor.nome.charAt(0)}</span>
                )}
              </div>
              <h3 className="text-sm font-medium text-gray-900">{sponsor.nome}</h3>
              {sponsor.link && (
                <a href={sponsor.link} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 text-xs text-blue-600 hover:underline">
                  <ExternalLink className="h-3 w-3" /> Visita sito
                </a>
              )}
              <div className="mt-3 flex gap-2">
                <button onClick={() => openEdit(sponsor)} className="text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => { if (confirm(`Eliminare "${sponsor.nome}"?`)) deleteMutation.mutate(sponsor.id) }} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Sponsor' : 'Nuovo Sponsor'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Nome</label>
                <input type="text" required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Logo</label>
                <div className="flex items-center gap-3">
                  {form.logo && <img src={form.logo} alt="Logo" className="h-12 w-12 rounded object-contain border border-gray-200" />}
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50">
                    <Upload className="h-4 w-4" /> Carica
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Link</label>
                <input type="url" value={form.link} onChange={e => setForm(f => ({ ...f, link: e.target.value }))} placeholder="https://" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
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
