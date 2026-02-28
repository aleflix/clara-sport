import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, X, Smartphone, Send } from 'lucide-react'
import api from '../../hooks/useApi'

interface StaffMember {
  id: string
  nome: string
  cognome: string
  ruolo: string
  email: string
  telefono: string
  gruppi: { id: string; nome: string }[]
  visitaMedica?: string | null
}

interface StaffForm {
  nome: string
  cognome: string
  ruolo: string
  email: string
  telefono: string
  gruppiIds: string[]
}

const ROLES = ['ALLENATORE', 'PREPARATORE', 'FISIOTERAPISTA', 'MEDICO']
const ROLE_LABELS: Record<string, string> = {
  ALLENATORE: 'Allenatore', PREPARATORE: 'Preparatore', FISIOTERAPISTA: 'Fisioterapista', MEDICO: 'Medico',
}
const SEASONS = ['2025/2026', '2024/2025', '2023/2024']

function getMedicalBadge(dateStr?: string | null) {
  if (!dateStr) return { label: 'Non impostata', color: 'bg-gray-100 text-gray-600' }
  const expiry = new Date(dateStr)
  const now = new Date()
  const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return { label: `Scaduta (${expiry.toLocaleDateString('it-IT')})`, color: 'bg-red-100 text-red-800' }
  if (diffDays <= 30) return { label: `In scadenza (${expiry.toLocaleDateString('it-IT')})`, color: 'bg-yellow-100 text-yellow-800' }
  return { label: `Valida (${expiry.toLocaleDateString('it-IT')})`, color: 'bg-green-100 text-green-800' }
}

export default function Technical() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [gruppoFilter, setGruppoFilter] = useState('')
  const [stagione, setStagione] = useState(SEASONS[0])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [form, setForm] = useState<StaffForm>({ nome: '', cognome: '', ruolo: 'ALLENATORE', email: '', telefono: '', gruppiIds: [] })
  const [appCredentialsModal, setAppCredentialsModal] = useState<StaffMember | null>(null)

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ['staff-technical', stagione],
    queryFn: () => api.get<StaffMember[]>(`/api/staff?ruolo=${ROLES.join(',')}&stagione=${stagione}`).then(r => r.data),
  })

  const { data: groups = [] } = useQuery({
    queryKey: ['groups', stagione],
    queryFn: () => api.get<{ id: string; nome: string }[]>(`/api/groups?stagione=${stagione}`).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: StaffForm) => api.post('/api/staff', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['staff-technical'] }); toast.success('Tecnico aggiunto'); closeModal() },
    onError: () => toast.error('Errore nella creazione'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: StaffForm }) => api.put(`/api/staff/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['staff-technical'] }); toast.success('Tecnico aggiornato'); closeModal() },
    onError: () => toast.error('Errore nell\'aggiornamento'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/staff/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['staff-technical'] }); toast.success('Tecnico rimosso') },
    onError: () => toast.error('Errore nell\'eliminazione'),
  })

  const inviteAppMutation = useMutation({
    mutationFn: (staffId: string) => api.post('/api/auth/invite-app', { staffId }),
    onSuccess: () => { toast.success('Credenziali app inviate con successo'); setAppCredentialsModal(null) },
    onError: () => toast.error('Errore nell\'invio delle credenziali'),
  })

  const filtered = useMemo(() => {
    let result = staff
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(m => `${m.nome} ${m.cognome}`.toLowerCase().includes(s) || m.email?.toLowerCase().includes(s))
    }
    if (roleFilter) result = result.filter(m => m.ruolo === roleFilter)
    if (gruppoFilter) result = result.filter(m => m.gruppi?.some(g => g.id === gruppoFilter))
    return result
  }, [staff, search, roleFilter, gruppoFilter])

  function openCreate() { setEditing(null); setForm({ nome: '', cognome: '', ruolo: 'ALLENATORE', email: '', telefono: '', gruppiIds: [] }); setModalOpen(true) }
  function openEdit(m: StaffMember) {
    setEditing(m)
    setForm({ nome: m.nome, cognome: m.cognome, ruolo: m.ruolo, email: m.email, telefono: m.telefono, gruppiIds: m.gruppi?.map(g => g.id) || [] })
    setModalOpen(true)
  }
  function closeModal() { setModalOpen(false); setEditing(null) }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editing) updateMutation.mutate({ id: editing.id, data: form })
    else createMutation.mutate(form)
  }

  function handleDelete(m: StaffMember) {
    if (confirm(`Eliminare "${m.nome} ${m.cognome}"?`)) deleteMutation.mutate(m.id)
  }

  function toggleGroup(groupId: string) {
    setForm(f => ({
      ...f,
      gruppiIds: f.gruppiIds.includes(groupId)
        ? f.gruppiIds.filter(id => id !== groupId)
        : [...f.gruppiIds, groupId],
    }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Staff Tecnico</h1>
        <div className="flex items-center gap-3">
          <select value={stagione} onChange={e => setStagione(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {SEASONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
            <Plus className="h-4 w-4" /> Aggiungi Tecnico
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Cerca per nome o email..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">Tutti i ruoli</option>
          {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
        <select value={gruppoFilter} onChange={e => setGruppoFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">Tutti i gruppi</option>
          {groups.map(g => <option key={g.id} value={g.id}>{g.nome}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun tecnico trovato</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Cognome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Ruolo</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Gruppi</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Visite Mediche</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Email</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(m => {
                const badge = getMedicalBadge(m.visitaMedica)
                return (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{m.nome}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{m.cognome}</td>
                    <td className="px-6 py-4 text-sm"><span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-800">{ROLE_LABELS[m.ruolo] || m.ruolo}</span></td>
                    <td className="px-6 py-4 text-sm text-gray-600">{m.gruppi?.map(g => g.nome).join(', ') || '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${badge.color}`}>{badge.label}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{m.email || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => setAppCredentialsModal(m)} className="mr-2 text-gray-400 hover:text-green-600" title="Credenziali App"><Smartphone className="h-4 w-4" /></button>
                      <button onClick={() => openEdit(m)} className="mr-2 text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(m)} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Tecnico' : 'Aggiungi Tecnico'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="mb-1 block text-sm font-medium text-gray-700">Nome</label><input required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
                <div><label className="mb-1 block text-sm font-medium text-gray-700">Cognome</label><input required value={form.cognome} onChange={e => setForm(f => ({ ...f, cognome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="mb-1 block text-sm font-medium text-gray-700">Ruolo</label><select value={form.ruolo} onChange={e => setForm(f => ({ ...f, ruolo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">{ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Assegnazione Gruppi</label>
                <div className="max-h-32 overflow-y-auto rounded-lg border border-gray-300 p-2">
                  {groups.length === 0 ? (
                    <p className="text-sm text-gray-400 italic">Nessun gruppo disponibile</p>
                  ) : (
                    groups.map(g => (
                      <label key={g.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-gray-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.gruppiIds.includes(g.id)}
                          onChange={() => toggleGroup(g.id)}
                          className="rounded border-gray-300 text-blue-600"
                        />
                        {g.nome}
                      </label>
                    ))
                  )}
                </div>
              </div>
              <div><label className="mb-1 block text-sm font-medium text-gray-700">Email</label><input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
              <div><label className="mb-1 block text-sm font-medium text-gray-700">Telefono</label><input value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">{editing ? 'Salva' : 'Aggiungi'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {appCredentialsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Credenziali App</h2>
              <button onClick={() => setAppCredentialsModal(null)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-700">Tecnico</p>
                <p className="text-sm text-gray-900">{appCredentialsModal.nome} {appCredentialsModal.cognome}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Email</p>
                <p className="text-sm text-gray-900">{appCredentialsModal.email || <span className="italic text-gray-400">Nessuna email impostata</span>}</p>
              </div>
              <p className="text-sm text-gray-500">Verrà inviata un'email con le credenziali per accedere all'app mobile.</p>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setAppCredentialsModal(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                <button
                  onClick={() => { if (appCredentialsModal.email) inviteAppMutation.mutate(appCredentialsModal.id); else toast.error('Il tecnico non ha un indirizzo email') }}
                  disabled={!appCredentialsModal.email || inviteAppMutation.isPending}
                  className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {inviteAppMutation.isPending ? 'Invio...' : 'Invia Credenziali App'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
