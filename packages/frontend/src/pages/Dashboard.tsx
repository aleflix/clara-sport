import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../hooks/useApi'
import { Users, UsersRound, TrendingUp, TrendingDown, Calendar, StickyNote, Stethoscope } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'

interface DashboardData {
  totalAthletes: number
  totalGroups: number
  cashFlow: {
    totalCollected: number
    toCollect: number
    totalPaid: number
    toPay: number
  }
  events: { id: string; title: string; date: string }[]
  medicalVisits: { expiring: number; expired: number; valid: number }
}

const defaultData: DashboardData = {
  totalAthletes: 0,
  totalGroups: 0,
  cashFlow: { totalCollected: 0, toCollect: 0, totalPaid: 0, toPay: 0 },
  events: [],
  medicalVisits: { expiring: 0, expired: 0, valid: 0 },
}

export default function Dashboard() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard').then(r => r.data),
    placeholderData: defaultData,
  })

  const [notes, setNotes] = useState(() => localStorage.getItem('golee_notes') || '')

  const handleNotesChange = (val: string) => {
    setNotes(val)
    localStorage.setItem('golee_notes', val)
  }

  const d = data || defaultData
  const cf = d.cashFlow || defaultData.cashFlow

  const chartData = [
    { name: 'Incassato', entrate: cf.totalCollected || 0, uscite: cf.totalPaid || 0 },
    { name: 'Da incassare', entrate: cf.toCollect || 0, uscite: cf.toPay || 0 },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#204798]" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard icon={<Users size={20} />} label="Atleti totali" value={d.totalAthletes} color="blue" />
        <KpiCard icon={<UsersRound size={20} />} label="Gruppi totali" value={d.totalGroups} color="green" />
        <KpiCard icon={<TrendingUp size={20} />} label="Totale incassato" value={`€ ${cf.totalCollected.toLocaleString('it-IT')}`} color="emerald" />
        <KpiCard icon={<TrendingDown size={20} />} label="Totale pagato" value={`€ ${cf.totalPaid.toLocaleString('it-IT')}`} color="orange" />
      </div>

      {/* Cash flow + Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cash flow chart */}
        <div className="lg:col-span-2 card p-5">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Flusso di cassa</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <MiniStat label="Incassato" value={cf.totalCollected} color="text-green-600" />
            <MiniStat label="Da incassare" value={cf.toCollect} color="text-[#204798]" />
            <MiniStat label="Pagato" value={cf.totalPaid} color="text-orange-600" />
            <MiniStat label="Da pagare" value={cf.toPay} color="text-[#F5333F]" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(v: number) => `€ ${v.toLocaleString('it-IT')}`} />
              <Legend />
              <Bar dataKey="entrate" name="Entrate" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="uscite" name="Uscite" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Mini calendar */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar size={18} className="text-[#204798]" />
            <h2 className="text-lg font-semibold text-gray-900">Oggi</h2>
          </div>
          <p className="text-sm text-gray-500 mb-3">
            {format(new Date(), 'EEEE d MMMM yyyy', { locale: it })}
          </p>
          {d.events.length === 0 ? (
            <p className="text-sm text-gray-400 italic">Nessun evento in programma</p>
          ) : (
            <ul className="space-y-2">
              {d.events.map(ev => (
                <li key={ev.id} className="flex items-center gap-2 text-sm">
                  <span className="w-2 h-2 rounded-full bg-[#204798] shrink-0" />
                  <span className="text-gray-700">{ev.title}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Notes + Medical visits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notes */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <StickyNote size={18} className="text-yellow-500" />
            <h2 className="text-lg font-semibold text-gray-900">Note</h2>
          </div>
          <textarea
            value={notes}
            onChange={e => handleNotesChange(e.target.value)}
            className="input h-32 resize-none"
            placeholder="Scrivi le tue note qui..."
          />
        </div>

        {/* Medical visits */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Stethoscope size={18} className="text-red-500" />
            <h2 className="text-lg font-semibold text-gray-900">Visite mediche</h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-green-800">Valide</span>
              <span className="text-lg font-semibold text-green-700">{d.medicalVisits.valid}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
              <span className="text-sm text-yellow-800">In scadenza</span>
              <span className="text-lg font-semibold text-yellow-700">{d.medicalVisits.expiring}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
              <span className="text-sm text-red-800">Scadute</span>
              <span className="text-lg font-semibold text-[#F5333F]">{d.medicalVisits.expired}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-[#204798]/5 text-[#204798]',
    green: 'bg-green-50 text-green-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-orange-50 text-orange-600',
  }
  return (
    <div className="card p-4 flex items-center gap-4">
      <div className={`p-2.5 rounded-lg ${colors[color] || colors.blue}`}>{icon}</div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-sm font-semibold ${color}`}>€ {value.toLocaleString('it-IT')}</p>
    </div>
  )
}
