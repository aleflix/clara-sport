import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, ChevronLeft, ChevronRight, X, Search, Filter } from 'lucide-react'
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import api from '../../hooks/useApi'

interface Event {
  id: string
  titolo: string
  tipo: string
  data: string
  oraInizio: string
  oraFine: string
  luogo: string
  staff: string[]
  note: string
}

interface EventForm {
  titolo: string
  tipo: string
  data: string
  oraInizio: string
  oraFine: string
  luogo: string
  note: string
}

type ViewMode = 'month' | 'week' | '3days' | 'day' | 'agenda'

const TIPI_EVENTO = ['Allenamento', 'Partita', 'Riunione', 'Evento', 'Altro']

export default function Events() {
  const queryClient = useQueryClient()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<ViewMode>('month')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Event | null>(null)
  const [filterTipo, setFilterTipo] = useState('')
  const [filterLuogo, setFilterLuogo] = useState('')
  const [filterResponsabile, setFilterResponsabile] = useState('')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState<EventForm>({
    titolo: '', tipo: 'Allenamento', data: format(new Date(), 'yyyy-MM-dd'),
    oraInizio: '09:00', oraFine: '10:00', luogo: '', note: '',
  })

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => api.get<Event[]>('/events').then(r => r.data),
  })

  const { data: staff = [] } = useQuery({
    queryKey: ['staff'],
    queryFn: () => api.get<{ id: string; nome: string; cognome: string }[]>('/staff').then(r => r.data),
  })

  const luoghi = useMemo(() => {
    const set = new Set(events.map(e => e.luogo).filter(Boolean))
    return Array.from(set).sort()
  }, [events])

  const saveMutation = useMutation({
    mutationFn: (data: EventForm) =>
      editing ? api.put(`/events/${editing.id}`, data) : api.post('/events', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      toast.success(editing ? 'Evento aggiornato' : 'Evento creato')
      closeModal()
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      toast.success('Evento eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const filteredEvents = useMemo(() =>
    events.filter(e =>
      (!filterTipo || e.tipo === filterTipo) &&
      (!filterLuogo || e.luogo === filterLuogo) &&
      (!filterResponsabile || e.staff?.includes(filterResponsabile)) &&
      (!search || e.titolo.toLowerCase().includes(search.toLowerCase()))
    ), [events, filterTipo, filterLuogo, filterResponsabile, search])

  function openCreate(date?: string) {
    setEditing(null)
    setForm({
      titolo: '', tipo: 'Allenamento', data: date || format(new Date(), 'yyyy-MM-dd'),
      oraInizio: '09:00', oraFine: '10:00', luogo: '', note: '',
    })
    setModalOpen(true)
  }

  function openEdit(event: Event) {
    setEditing(event)
    setForm({ titolo: event.titolo, tipo: event.tipo, data: event.data, oraInizio: event.oraInizio, oraFine: event.oraFine, luogo: event.luogo, note: event.note })
    setModalOpen(true)
  }

  function closeModal() { setModalOpen(false); setEditing(null) }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  const navigate = (dir: number) => {
    if (view === 'month') setCurrentDate(d => dir > 0 ? addMonths(d, 1) : subMonths(d, 1))
    else if (view === '3days') setCurrentDate(d => addDays(d, dir * 3))
    else setCurrentDate(d => addDays(d, dir * (view === 'week' ? 7 : 1)))
  }

  // Calendar grid
  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calStart = startOfWeek(monthStart, { locale: it })
  const calEnd = endOfWeek(monthEnd, { locale: it })
  const days: Date[] = []
  let day = calStart
  while (day <= calEnd) { days.push(day); day = addDays(day, 1) }

  // 3-day view days
  const threeDays: Date[] = [currentDate, addDays(currentDate, 1), addDays(currentDate, 2)]

  // Week view days
  const weekStart = startOfWeek(currentDate, { locale: it })
  const weekDays: Date[] = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const getEventsForDay = (d: Date) =>
    filteredEvents.filter(e => {
      try { return isSameDay(parseISO(e.data), d) } catch { return false }
    })

  const typeColor = (tipo: string) => {
    const colors: Record<string, string> = {
      Allenamento: 'bg-green-100 text-green-800',
      Partita: 'bg-[#204798]/10 text-[#204798]',
      Riunione: 'bg-yellow-100 text-yellow-800',
      Evento: 'bg-purple-100 text-purple-800',
    }
    return colors[tipo] || 'bg-gray-100 text-gray-800'
  }

  const viewLabel = () => {
    if (view === 'month') return format(currentDate, 'MMMM yyyy', { locale: it })
    if (view === 'day') return format(currentDate, 'd MMMM yyyy', { locale: it })
    if (view === '3days') return `${format(currentDate, 'd MMM', { locale: it })} — ${format(addDays(currentDate, 2), 'd MMM yyyy', { locale: it })}`
    return format(currentDate, "'Settimana del' d MMM yyyy", { locale: it })
  }

  const renderDayList = (daysList: Date[]) => (
    <div className="rounded-lg border border-gray-200 bg-white">
      <div className={`grid grid-cols-${daysList.length} divide-x divide-gray-200`} style={{ gridTemplateColumns: `repeat(${daysList.length}, minmax(0, 1fr))` }}>
        {daysList.map((d, i) => (
          <div key={i} className="p-2 text-center text-xs font-medium text-gray-500 bg-gray-50">
            {format(d, 'EEE d MMM', { locale: it })}
          </div>
        ))}
      </div>
      <div className="divide-x divide-gray-200" style={{ display: 'grid', gridTemplateColumns: `repeat(${daysList.length}, minmax(0, 1fr))` }}>
        {daysList.map((d, i) => {
          const dayEvents = getEventsForDay(d)
          return (
            <div key={i} onClick={() => openCreate(format(d, 'yyyy-MM-dd'))} className={`min-h-[300px] cursor-pointer p-2 ${isSameDay(d, new Date()) ? 'bg-[#204798]/5' : ''}`}>
              <div className="space-y-2">
                {dayEvents.length === 0 ? (
                  <p className="py-8 text-center text-xs text-gray-400">Nessun evento</p>
                ) : (
                  dayEvents.map(event => (
                    <div key={event.id} onClick={e => { e.stopPropagation(); openEdit(event) }} className={`rounded-lg border border-gray-200 p-2 text-xs hover:bg-gray-50 cursor-pointer`}>
                      <div className={`inline-block rounded px-1.5 py-0.5 text-xs font-medium mb-1 ${typeColor(event.tipo)}`}>{event.tipo}</div>
                      <p className="font-medium text-gray-900">{event.titolo}</p>
                      <p className="text-gray-500">{event.oraInizio} - {event.oraFine}</p>
                      {event.luogo && <p className="text-gray-400">{event.luogo}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Calendario Eventi</h1>
        <button onClick={() => openCreate()} className="flex items-center gap-2 rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82]">
          <Plus className="h-4 w-4" /> Nuovo Evento
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-gray-300 p-1">
          {([['month', 'Mese'], ['week', 'Settimana'], ['3days', '3 Giorni'], ['day', 'Giorno'], ['agenda', 'Agenda']] as [ViewMode, string][]).map(([v, label]) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 text-sm ${view === v ? 'bg-[#204798] text-white' : 'hover:bg-gray-100'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="rounded-lg border border-gray-300 p-2 hover:bg-gray-50"><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[200px] text-center text-sm font-medium">{viewLabel()}</span>
          <button onClick={() => navigate(1)} className="rounded-lg border border-gray-300 p-2 hover:bg-gray-50"><ChevronRight className="h-4 w-4" /></button>
          <button onClick={() => setCurrentDate(new Date())} className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50">Oggi</button>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Cerca..." value={search} onChange={e => setSearch(e.target.value)} className="rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm w-48" />
          </div>
          <select value={filterTipo} onChange={e => setFilterTipo(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Tutti i tipi</option>
            {TIPI_EVENTO.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={filterLuogo} onChange={e => setFilterLuogo(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Tutti i luoghi</option>
            {luoghi.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          <select value={filterResponsabile} onChange={e => setFilterResponsabile(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">Tutti i responsabili</option>
            {staff.map(s => <option key={s.id} value={s.id}>{s.cognome} {s.nome}</option>)}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
      ) : view === 'agenda' ? (
        <div className="space-y-2">
          {filteredEvents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun evento trovato</div>
          ) : (
            filteredEvents
              .sort((a, b) => a.data.localeCompare(b.data))
              .map(event => (
                <div key={event.id} onClick={() => openEdit(event)} className="flex cursor-pointer items-center gap-4 rounded-lg border border-gray-200 bg-white p-4 hover:bg-gray-50">
                  <div className="text-center">
                    <div className="text-xs text-gray-500">{(() => { try { return format(parseISO(event.data), 'EEE', { locale: it }) } catch { return '' } })()}</div>
                    <div className="text-lg font-bold">{(() => { try { return format(parseISO(event.data), 'd', { locale: it }) } catch { return '' } })()}</div>
                    <div className="text-xs text-gray-500">{(() => { try { return format(parseISO(event.data), 'MMM', { locale: it }) } catch { return '' } })()}</div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{event.titolo}</p>
                    <p className="text-xs text-gray-500">{event.oraInizio} - {event.oraFine} | {event.luogo}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${typeColor(event.tipo)}`}>{event.tipo}</span>
                </div>
              ))
          )}
        </div>
      ) : view === 'month' ? (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <div className="grid grid-cols-7 bg-gray-50">
            {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(d => (
              <div key={d} className="px-2 py-2 text-center text-xs font-medium text-gray-500">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-gray-200">
            {days.map((d, i) => {
              const dayEvents = getEventsForDay(d)
              return (
                <div
                  key={i}
                  onClick={() => openCreate(format(d, 'yyyy-MM-dd'))}
                  className={`min-h-[100px] cursor-pointer p-1 ${!isSameMonth(d, currentDate) ? 'bg-gray-50 text-gray-400' : ''} ${isSameDay(d, new Date()) ? 'bg-[#204798]/5' : ''}`}
                >
                  <div className="text-right text-xs font-medium">{format(d, 'd')}</div>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 3).map(ev => (
                      <div key={ev.id} onClick={e => { e.stopPropagation(); openEdit(ev) }} className={`truncate rounded px-1 py-0.5 text-xs ${typeColor(ev.tipo)}`}>
                        {ev.oraInizio} {ev.titolo}
                      </div>
                    ))}
                    {dayEvents.length > 3 && <div className="text-xs text-gray-500 px-1">+{dayEvents.length - 3} altri</div>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : view === '3days' ? (
        renderDayList(threeDays)
      ) : view === 'week' ? (
        renderDayList(weekDays)
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="space-y-2">
            {getEventsForDay(currentDate).length === 0 ? (
              <p className="py-8 text-center text-gray-500">Nessun evento per questa giornata</p>
            ) : (
              getEventsForDay(currentDate).map(event => (
                <div key={event.id} onClick={() => openEdit(event)} className="flex cursor-pointer items-center gap-4 rounded-lg border border-gray-200 p-3 hover:bg-gray-50">
                  <div className="text-sm font-medium text-gray-600">{event.oraInizio} - {event.oraFine}</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{event.titolo}</p>
                    <p className="text-xs text-gray-500">{event.luogo}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${typeColor(event.tipo)}`}>{event.tipo}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 overflow-y-auto p-4 !mt-0">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl my-auto">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? 'Modifica Evento' : 'Nuovo Evento'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Titolo</label>
                <input type="text" required value={form.titolo} onChange={e => setForm(f => ({ ...f, titolo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Tipo</label>
                  <select value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                    {TIPI_EVENTO.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Data</label>
                  <input type="date" required value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Ora Inizio</label>
                  <input type="time" value={form.oraInizio} onChange={e => setForm(f => ({ ...f, oraInizio: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Ora Fine</label>
                  <input type="time" value={form.oraFine} onChange={e => setForm(f => ({ ...f, oraFine: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Luogo</label>
                <input type="text" value={form.luogo} onChange={e => setForm(f => ({ ...f, luogo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Note</label>
                <textarea value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} rows={3} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-between pt-2">
                <div>
                  {editing && (
                    <button type="button" onClick={() => { if (confirm('Eliminare questo evento?')) { deleteMutation.mutate(editing.id); closeModal() } }} className="rounded-lg border border-red-300 px-4 py-2 text-sm text-[#F5333F] hover:bg-[#F5333F]/5">
                      Elimina
                    </button>
                  )}
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={closeModal} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Annulla</button>
                  <button type="submit" disabled={saveMutation.isPending} className="rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82] disabled:opacity-50">
                    {saveMutation.isPending ? 'Salvataggio...' : 'Salva'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
