import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Search, RotateCcw } from 'lucide-react'
import api from '../../hooks/useApi'

interface StaffMember {
  id: string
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

export default function ArchiveManagerial() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ['staff-managerial-archived'],
    queryFn: () => api.get<StaffMember[]>(`/api/staff?isArchived=true&ruolo=${ROLES.join(',')}`).then(r => r.data),
  })

  const restoreMutation = useMutation({
    mutationFn: (id: string) => api.put(`/api/staff/${id}`, { isArchived: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-managerial-archived'] })
      queryClient.invalidateQueries({ queryKey: ['staff-managerial'] })
      toast.success('Dirigente ripristinato')
    },
    onError: () => toast.error('Errore nel ripristino'),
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Archivio Staff Dirigenziale</h1>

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
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun dirigente archiviato</div>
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
                    <button onClick={() => restoreMutation.mutate(m.id)} className="flex items-center gap-1 ml-auto text-sm text-blue-600 hover:text-blue-800">
                      <RotateCcw className="h-4 w-4" /> Ripristina
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
