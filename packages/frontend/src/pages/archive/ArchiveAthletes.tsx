import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Search, RotateCcw } from 'lucide-react'
import { format, differenceInYears } from 'date-fns'
import api from '../../hooks/useApi'

interface Athlete {
  id: string
  nome: string
  cognome: string
  data_nascita: string
  email: string
  telefono: string
  codice_fiscale: string
  gruppi: { id: string; nome: string }[]
}

const PAGE_SIZE = 25

export default function ArchiveAthletes() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)

  const { data: athletes = [], isLoading } = useQuery({
    queryKey: ['athletes-archived'],
    queryFn: () => api.get<Athlete[]>('/api/athletes?isArchived=true').then(r => r.data),
  })

  const restoreMutation = useMutation({
    mutationFn: (id: string) => api.put(`/api/athletes/${id}`, { isArchived: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['athletes-archived'] })
      queryClient.invalidateQueries({ queryKey: ['athletes'] })
      toast.success('Atleta ripristinato')
    },
    onError: () => toast.error('Errore nel ripristino'),
  })

  const filtered = useMemo(() => {
    if (!search) return athletes
    const s = search.toLowerCase()
    return athletes.filter(a =>
      `${a.nome} ${a.cognome}`.toLowerCase().includes(s) ||
      a.email?.toLowerCase().includes(s) ||
      a.codice_fiscale?.toLowerCase().includes(s)
    )
  }, [athletes, search])

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)

  function calcAge(dob: string) {
    if (!dob) return '-'
    return differenceInYears(new Date(), new Date(dob))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Archivio Atleti</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Cerca per nome, email o CF..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun atleta archiviato</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Data Nascita</th>
                  <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Età</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Telefono</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">CF</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {paged.map(a => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{a.cognome} {a.nome}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{a.data_nascita ? format(new Date(a.data_nascita), 'dd/MM/yyyy') : '-'}</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">{calcAge(a.data_nascita)}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{a.email || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{a.telefono || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 font-mono">{a.codice_fiscale || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => restoreMutation.mutate(a.id)} className="flex items-center gap-1 ml-auto text-sm text-blue-600 hover:text-blue-800" title="Ripristina">
                        <RotateCcw className="h-4 w-4" /> Ripristina
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">{filtered.length} atleti archiviati</p>
              <div className="flex gap-1">
                {Array.from({ length: totalPages }, (_, i) => (
                  <button key={i} onClick={() => setPage(i)} className={`rounded px-3 py-1 text-sm ${page === i ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>{i + 1}</button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
