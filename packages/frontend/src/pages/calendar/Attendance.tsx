import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Check, X as XIcon, Clock, Search, Users } from 'lucide-react'
import api from '../../hooks/useApi'

interface Event {
  id: string
  titolo: string
  dataOra: string
  tipo: string
}

interface AttendanceRecord {
  atletaId: string
  nome: string
  cognome: string
  stato: 'presente' | 'assente' | 'giustificato'
}

interface PersonAttendance {
  atletaId: string
  nome: string
  cognome: string
  presenze: Record<string, 'presente' | 'assente' | 'giustificato' | undefined>
}

type TabView = 'evento' | 'persona'

export default function Attendance() {
  const queryClient = useQueryClient()
  const [selectedEvent, setSelectedEvent] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<TabView>('evento')

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: () => api.get<Event[]>('/events').then(r => r.data),
  })

  const { data: attendances = [], isLoading } = useQuery({
    queryKey: ['attendances', selectedEvent],
    queryFn: () => api.get<AttendanceRecord[]>(`/attendances?eventId=${selectedEvent}`).then(r => r.data),
    enabled: !!selectedEvent,
  })

  const recentEvents = useMemo(() =>
    [...events].sort((a, b) => (b.dataOra ?? '').localeCompare(a.dataOra ?? '')).slice(0, 10),
    [events]
  )

  const { data: allAttendances = [] } = useQuery({
    queryKey: ['attendances-all', recentEvents.map(e => e.id).join(',')],
    queryFn: async () => {
      const results = await Promise.all(
        recentEvents.map(ev =>
          api.get<AttendanceRecord[]>(`/attendances?eventId=${ev.id}`)
            .then(r => r.data.map(a => ({ ...a, eventId: ev.id })))
            .catch(() => [])
        )
      )
      return results.flat()
    },
    enabled: tab === 'persona' && recentEvents.length > 0,
  })

  const personAttendances = useMemo(() => {
    const map = new Map<string, PersonAttendance>()
    for (const a of allAttendances) {
      if (!map.has(a.atletaId)) {
        map.set(a.atletaId, { atletaId: a.atletaId, nome: a.nome, cognome: a.cognome, presenze: {} })
      }
      const entry = map.get(a.atletaId)!
      entry.presenze[(a as { eventId: string }).eventId] = a.stato
    }
    return Array.from(map.values()).sort((a, b) => a.cognome.localeCompare(b.cognome))
  }, [allAttendances])

  const filteredPersonAttendances = useMemo(() =>
    personAttendances.filter(p =>
      `${p.nome} ${p.cognome}`.toLowerCase().includes(search.toLowerCase())
    ), [personAttendances, search])

  const saveMutation = useMutation({
    mutationFn: (data: { eventId: string; atletaId: string; stato: string }) =>
      api.post('/attendances', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendances', selectedEvent] })
      toast.success('Presenza aggiornata')
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const filtered = useMemo(() =>
    attendances.filter(a =>
      `${a.nome} ${a.cognome}`.toLowerCase().includes(search.toLowerCase())
    ), [attendances, search])

  const stats = useMemo(() => ({
    presenti: attendances.filter(a => a.stato === 'presente').length,
    assenti: attendances.filter(a => a.stato === 'assente').length,
    giustificati: attendances.filter(a => a.stato === 'giustificato').length,
  }), [attendances])

  function markAttendance(atletaId: string, stato: 'presente' | 'assente' | 'giustificato') {
    saveMutation.mutate({ eventId: selectedEvent, atletaId, stato })
  }

  const getPersonStats = (p: PersonAttendance) => {
    const vals = Object.values(p.presenze)
    return {
      presenti: vals.filter(v => v === 'presente').length,
      assenti: vals.filter(v => v === 'assente').length,
      totale: recentEvents.length,
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Presenze</h1>

      <div className="flex items-center gap-1 rounded-lg border border-gray-300 p-1 w-fit">
        <button onClick={() => setTab('evento')} className={`rounded-md px-4 py-1.5 text-sm ${tab === 'evento' ? 'bg-[#204798] text-white' : 'hover:bg-gray-100'}`}>
          Per evento
        </button>
        <button onClick={() => setTab('persona')} className={`rounded-md px-4 py-1.5 text-sm flex items-center gap-1.5 ${tab === 'persona' ? 'bg-[#204798] text-white' : 'hover:bg-gray-100'}`}>
          <Users className="h-3.5 w-3.5" /> Per persona
        </button>
      </div>

      {tab === 'evento' ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Seleziona Evento</label>
              <select
                value={selectedEvent}
                onChange={e => setSelectedEvent(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Seleziona un evento...</option>
                {events.map(ev => (
                  <option key={ev.id} value={ev.id}>{ev.dataOra ? new Date(ev.dataOra).toLocaleDateString('it-IT') : ''} — {ev.titolo}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedEvent && (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-center">
                  <p className="text-2xl font-bold text-green-700">{stats.presenti}</p>
                  <p className="text-sm text-green-600">Presenti</p>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
                  <p className="text-2xl font-bold text-[#F5333F]">{stats.assenti}</p>
                  <p className="text-sm text-[#F5333F]">Assenti</p>
                </div>
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-center">
                  <p className="text-2xl font-bold text-yellow-700">{stats.giustificati}</p>
                  <p className="text-sm text-yellow-600">Giustificati</p>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Cerca atleta..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
              </div>

              {isLoading ? (
                <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
              ) : filtered.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun atleta trovato</div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Atleta</th>
                        <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Stato</th>
                        <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Azioni</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {filtered.map(a => (
                        <tr key={a.atletaId} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{a.cognome} {a.nome}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                              a.stato === 'presente' ? 'bg-green-100 text-green-800' :
                              a.stato === 'assente' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {a.stato === 'presente' ? 'Presente' : a.stato === 'assente' ? 'Assente' : 'Giustificato'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="inline-flex gap-1">
                              <button onClick={() => markAttendance(a.atletaId, 'presente')} className={`rounded-lg p-2 ${a.stato === 'presente' ? 'bg-green-100 text-green-700' : 'text-gray-400 hover:bg-green-50 hover:text-green-600'}`} title="Presente">
                                <Check className="h-4 w-4" />
                              </button>
                              <button onClick={() => markAttendance(a.atletaId, 'assente')} className={`rounded-lg p-2 ${a.stato === 'assente' ? 'bg-red-100 text-[#F5333F]' : 'text-gray-400 hover:bg-[#F5333F]/5 hover:text-[#F5333F]'}`} title="Assente">
                                <XIcon className="h-4 w-4" />
                              </button>
                              <button onClick={() => markAttendance(a.atletaId, 'giustificato')} className={`rounded-lg p-2 ${a.stato === 'giustificato' ? 'bg-yellow-100 text-yellow-700' : 'text-gray-400 hover:bg-yellow-50 hover:text-yellow-600'}`} title="Giustificato">
                                <Clock className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Cerca atleta..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
          </div>

          {recentEvents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun evento recente</div>
          ) : filteredPersonAttendances.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun dato di presenza trovato</div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500 sticky left-0 bg-gray-50 z-10">Atleta</th>
                    {recentEvents.map(ev => (
                      <th key={ev.id} className="px-2 py-3 text-center text-xs font-medium text-gray-500 min-w-[80px]">
                        <div>{ev.dataOra ? new Date(ev.dataOra).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) : ''}</div>
                        <div className="truncate max-w-[80px] font-normal">{ev.titolo}</div>
                      </th>
                    ))}
                    <th className="px-3 py-3 text-center text-xs font-medium uppercase text-gray-500 bg-green-50">Presenze</th>
                    <th className="px-3 py-3 text-center text-xs font-medium uppercase text-gray-500 bg-red-50">Assenze</th>
                    <th className="px-3 py-3 text-center text-xs font-medium uppercase text-gray-500 bg-[#204798]/5">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {filteredPersonAttendances.map(p => {
                    const pStats = getPersonStats(p)
                    const pct = pStats.totale > 0 ? Math.round((pStats.presenti / pStats.totale) * 100) : 0
                    return (
                      <tr key={p.atletaId} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 sticky left-0 bg-white z-10">{p.cognome} {p.nome}</td>
                        {recentEvents.map(ev => {
                          const stato = p.presenze[ev.id]
                          return (
                            <td key={ev.id} className="px-2 py-3 text-center">
                              {stato === 'presente' ? (
                                <span className="inline-block h-6 w-6 rounded-full bg-green-500 text-white text-xs leading-6">P</span>
                              ) : stato === 'assente' ? (
                                <span className="inline-block h-6 w-6 rounded-full bg-[#F5333F] text-white text-xs leading-6">A</span>
                              ) : stato === 'giustificato' ? (
                                <span className="inline-block h-6 w-6 rounded-full bg-yellow-400 text-white text-xs leading-6">G</span>
                              ) : (
                                <span className="inline-block h-6 w-6 rounded-full bg-gray-200 text-gray-500 text-xs leading-6">—</span>
                              )}
                            </td>
                          )
                        })}
                        <td className="px-3 py-3 text-center text-sm font-medium text-green-700 bg-green-50">{pStats.presenti}</td>
                        <td className="px-3 py-3 text-center text-sm font-medium text-[#F5333F] bg-red-50">{pStats.assenti}</td>
                        <td className="px-3 py-3 text-center text-sm font-medium bg-[#204798]/5">
                          <span className={pct >= 75 ? 'text-green-700' : pct >= 50 ? 'text-yellow-700' : 'text-[#F5333F]'}>{pct}%</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
