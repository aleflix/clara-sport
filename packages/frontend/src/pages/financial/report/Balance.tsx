import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { ChevronDown, ChevronUp } from 'lucide-react'
import api from '../../../hooks/useApi'

interface BalanceData {
  totaleIncassato: number
  totalePagato: number
  bilancio: number
  saldoCassa: number
  entratePerCausale: { causale: string; importo: number }[]
  uscitePerCausale: { causale: string; importo: number }[]
  andamentoMensile: { mese: string; entrate: number; uscite: number }[]
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16']

const STAGIONI = [
  { label: '2025/2026', from: '2025-09-01', to: '2026-08-31' },
  { label: '2024/2025', from: '2024-09-01', to: '2025-08-31' },
  { label: '2023/2024', from: '2023-09-01', to: '2024-08-31' },
]

const DEFAULT_ITEMS_SHOWN = 5

export default function Balance() {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date()
    d.setMonth(0, 1)
    return d.toISOString().split('T')[0]
  })
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0])
  const [filterBySeason, setFilterBySeason] = useState(false)
  const [selectedSeason, setSelectedSeason] = useState(STAGIONI[0].label)
  const [showAllEntrate, setShowAllEntrate] = useState(false)
  const [showAllUscite, setShowAllUscite] = useState(false)

  const handleSeasonToggle = (checked: boolean) => {
    setFilterBySeason(checked)
    if (checked) {
      const season = STAGIONI.find(s => s.label === selectedSeason) || STAGIONI[0]
      setDateFrom(season.from)
      setDateTo(season.to)
    }
  }

  const handleSeasonChange = (label: string) => {
    setSelectedSeason(label)
    const season = STAGIONI.find(s => s.label === label)
    if (season) {
      setDateFrom(season.from)
      setDateTo(season.to)
    }
  }

  const { data, isLoading } = useQuery<BalanceData>({
    queryKey: ['balance', dateFrom, dateTo],
    queryFn: () => api.get(`/reports/balance?dataFrom=${dateFrom}&dataTo=${dateTo}`).then(r => r.data),
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bilancio</h1>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={filterBySeason}
              onChange={e => handleSeasonToggle(e.target.checked)}
              className="rounded border-gray-300"
            />
            Filtra per stagione
          </label>
          {filterBySeason ? (
            <select
              value={selectedSeason}
              onChange={e => handleSeasonChange(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#204798]"
            >
              {STAGIONI.map(s => <option key={s.label} value={s.label}>{s.label}</option>)}
            </select>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">Da:</label>
                <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#204798]" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">A:</label>
                <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#204798]" />
              </div>
            </>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" /></div>
      ) : !data ? (
        <div className="text-center py-12 text-gray-500">Nessun dato disponibile</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="text-sm text-green-600 font-medium">Totale Incassato</div>
              <div className="text-2xl font-bold text-green-700">{formatCurrency(data.totaleIncassato)}</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="text-sm text-[#F5333F] font-medium">Totale Pagato</div>
              <div className="text-2xl font-bold text-[#F5333F]">{formatCurrency(data.totalePagato)}</div>
            </div>
            <div className={`border rounded-lg p-4 ${data.bilancio >= 0 ? 'bg-[#204798]/5 border-blue-200' : 'bg-orange-50 border-orange-200'}`}>
              <div className={`text-sm font-medium ${data.bilancio >= 0 ? 'text-[#204798]' : 'text-orange-600'}`}>Bilancio</div>
              <div className={`text-2xl font-bold ${data.bilancio >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>{formatCurrency(data.bilancio)}</div>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="text-sm text-purple-600 font-medium">Saldo Cassa</div>
              <div className="text-2xl font-bold text-purple-700">{formatCurrency(data.saldoCassa)}</div>
            </div>
          </div>

          {data.andamentoMensile && data.andamentoMensile.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6 mb-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Andamento Mensile</h2>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={data.andamentoMensile}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mese" />
                  <YAxis tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                  <Bar dataKey="entrate" name="Entrate" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="uscite" name="Uscite" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {data.entratePerCausale && data.entratePerCausale.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Entrate per Causale</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={data.entratePerCausale} dataKey="importo" nameKey="causale" cx="50%" cy="50%" outerRadius={100} label={({ causale, percent }) => `${causale} (${(percent * 100).toFixed(0)}%)`}>
                      {data.entratePerCausale.map((_: { causale: string; importo: number }, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {(showAllEntrate ? data.entratePerCausale : data.entratePerCausale.slice(0, DEFAULT_ITEMS_SHOWN)).map((e: { causale: string; importo: number }, i: number) => (
                    <div key={e.causale} className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="text-gray-700">{e.causale}</span>
                      </div>
                      <span className="font-medium text-gray-900">{formatCurrency(e.importo)}</span>
                    </div>
                  ))}
                </div>
                {data.entratePerCausale.length > DEFAULT_ITEMS_SHOWN && (
                  <button
                    onClick={() => setShowAllEntrate(!showAllEntrate)}
                    className="mt-3 flex items-center gap-1 text-sm text-[#204798] hover:text-[#204798]"
                  >
                    {showAllEntrate ? <><ChevronUp className="w-4 h-4" /> Mostra meno</> : <><ChevronDown className="w-4 h-4" /> Vedi tutte ({data.entratePerCausale.length})</>}
                  </button>
                )}
              </div>
            )}

            {data.uscitePerCausale && data.uscitePerCausale.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Uscite per Causale</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={data.uscitePerCausale} dataKey="importo" nameKey="causale" cx="50%" cy="50%" outerRadius={100} label={({ causale, percent }) => `${causale} (${(percent * 100).toFixed(0)}%)`}>
                      {data.uscitePerCausale.map((_: { causale: string; importo: number }, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {(showAllUscite ? data.uscitePerCausale : data.uscitePerCausale.slice(0, DEFAULT_ITEMS_SHOWN)).map((u: { causale: string; importo: number }, i: number) => (
                    <div key={u.causale} className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="text-gray-700">{u.causale}</span>
                      </div>
                      <span className="font-medium text-gray-900">{formatCurrency(u.importo)}</span>
                    </div>
                  ))}
                </div>
                {data.uscitePerCausale.length > DEFAULT_ITEMS_SHOWN && (
                  <button
                    onClick={() => setShowAllUscite(!showAllUscite)}
                    className="mt-3 flex items-center gap-1 text-sm text-[#204798] hover:text-[#204798]"
                  >
                    {showAllUscite ? <><ChevronUp className="w-4 h-4" /> Mostra meno</> : <><ChevronDown className="w-4 h-4" /> Vedi tutte ({data.uscitePerCausale.length})</>}
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
