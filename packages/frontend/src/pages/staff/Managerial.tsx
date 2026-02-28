import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, X, Send, KeyRound } from 'lucide-react'
import api from '../../hooks/useApi'

interface StaffMember {
  id: string
  nome: string
  cognome: string
  ruolo: string
  email: string
  telefono: string
  ruoloPortale?: string
}

interface StaffForm {
  nome: string
  cognome: string
  ruolo: string
  email: string
  telefono: string
}

const ROLES = ['PRESIDENTE', 'SEGRETARIO', 'TESORIERE', 'VICEPRESIDENTE', 'CONSIGLIERE', 'DIRIGENTE']
const ROLE_LABELS: Record<string, string> = {
  PRESIDENTE: 'Presidente', SEGRETARIO: 'Segretario', TESORIERE: 'Tesoriere',
  VICEPRESIDENTE: 'Vicepresidente', CONSIGLIERE: 'Consigliere', DIRIGENTE: 'Dirigente',
}

const PORTAL_ROLES = ['MANAGER', 'DIRIGENTE'] as const
const PORTAL_ROLE_LABELS: Record<string, string> = {
  MANAGER: 'Manager',
  DIRIGENTE: 'Dirigente',
}

export default function Managerial() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [form, setForm] = useState<StaffForm>({ nome: '', cognome: '', ruolo: 'PRESIDENTE', email: '', telefono: '' })
  const [credentialsModal, setCredentialsModal] = useState<StaffMember | null>(null)
  const [portalRole, setPortalRole] = useState<string>('DIRIGENTE')

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ['staff-managerial'],
    queryFn: () => api.get<StaffMember[]>(`/api/staff?ruolo=${ROLES.join(',')}`).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: StaffForm) => api.post('/api/staff', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['staff-managerial'] }); toast.success('Dirigente aggiunto'); closeModal() },
    onError: () => toast.error('Errore nella creazione'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: StaffForm }) => api.put(`/api/staff/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['staff-managerial'] }); toast.success('Dirigente aggiornato'); closeModal() },
    onError: () => toast.error('Errore nell\'aggiornamento'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/staff/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['staff-managerial'] }); toast.success('Dirigente rimosso') },
    onError: () => toast.error('Errore nell\'eliminazione'),
  })

  const inviteMutation = useMutation({
    mutationFn: ({ staffId, ruoloPortale }: { staffId: string; ruoloPortale: string }) =>
      api.post('/api/auth/invite-staff', { staffId, ruoloPortale }),
    onSuccess: () => { toast.success('Credenziali inviate con successo'); setCredentialsModal(null) },
    onError: () => toast.error('Errore nell\'invio delle credenziali'),
  })

  const filtered = useMemo(() => {
    let result = staff
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(m => `${m.nome} ${m.cognome}`.toLowerCase().includes(s) || m.email?.toLowerCase().includes(s))
    }
    if (roleFilter) result = result.filter(m => m.ruolo === roleFilter)
    return result
  }, [staff, search, roleFilter])

  function openCreate() { setEditing(null); setForm({ nome: '', cognome: '', ruolo: 'PRESIDENTE', email: '', telefono: '' }); setModalOpen(true) }
  function openEdit(m: StaffMember) { setEditing(m); setForm({ nome: m.nome, cognome: m.cognome, ruolo: m.ruolo, email: m.email, telefono: m.telefono }); setModalOpen(true) }
  function closeModal() { setModalOpen(false); setEditing(null) }

  function openCredentials(m: StaffMember) {
    setCredentialsModal(m)
    setPortalRole(m.ruoloPortale || 'DIRIGENTE')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editing) updateMutation.mutate({ id: editing.id, data: form })
    else createMutation.mutate(form)
  }

  function handleDelete(m: StaffMember) {
    if (confirm(`Eliminare "${m.nome} ${m.cognome}"?`)) deleteMutation.mutate(m.id)
  }

  function handleSendCredentials() {
    if (!credentialsModal) return
    if (!credentialsModal.email) {
      toast.error('Il dirigente non ha un indirizzo email')
      return
    }
    inviteMutation.mutate({ staffId: credentialsModal.id, ruoloPortale: portalRole })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Staff Dirigenziale</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Aggiungi Dirigente
        </button>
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
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun dirigente trovato</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Cognome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Ruolo</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Telefono</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(m => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{m.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{m.cognome}</td>
                  <td className="px-6 py-4 text-sm"><span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-800">{ROLE_LABELS[m.ruolo] || m.ruolo}</span></td>
                  <td className="px-6 py-4 text-sm text-gray-600">{m.email || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{m.telefono || '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openCredentials(m)} className="mr-2 text-gray-400 hover:text-green-600" title="Credenziali accesso"><KeyRound className="h-4 w-4" /></button>
                    <button onClick={() => openEdit(m)} className="mr-2 text-gray-400 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => handleDelete(m)} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Dirigente' : 'Aggiungi Dirigente'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="mb-1 block text-sm font-medium text-gray-700">Nome</label><input required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
                <div><label className="mb-1 block text-sm font-medium text-gray-700">Cognome</label><input required value={form.cognome} onChange={e => setForm(f => ({ ...f, cognome: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="mb-1 block text-sm font-medium text-gray-700">Ruolo</label><select value={form.ruolo} onChange={e => setForm(f => ({ ...f, ruolo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">{ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></div>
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

      {credentialsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Credenziali Accesso</h2>
              <button onClick={() => setCredentialsModal(null)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-700">Dirigente</p>
                <p className="text-sm text-gray-900">{credentialsModal.nome} {credentialsModal.cognome}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Email</p>
                <p className="text-sm text-gray-900">{credentialsModal.email || <span className="italic text-gray-400">Nessuna email impostata</span>}</p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Ruolo Portale</label>
                <select value={portalRole} onChange={e => setPortalRole(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                  {PORTAL_ROLES.map(r => <option key={r} value={r}>{PORTAL_ROLE_LABELS[r]}</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setCredentialsModal(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                <button
                  onClick={handleSendCredentials}
                  disabled={!credentialsModal.email || inviteMutation.isPending}
                  className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {inviteMutation.isPending ? 'Invio...' : 'Invia Credenziali'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
