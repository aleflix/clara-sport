import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Save } from 'lucide-react'
import api from '../../hooks/useApi'

interface BillingData {
  codiceFiscale: string
  partitaIva: string
  regimeFiscale: string
  codiceDestinatario: string
  pec: string
  iban: string
}

const REGIMI_FISCALI = [
  'Regime Forfettario',
  'Regime Ordinario',
  'Regime dei Minimi',
  'Ente non commerciale',
]

export default function BillingInfo() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<BillingData>({
    codiceFiscale: '',
    partitaIva: '',
    regimeFiscale: '',
    codiceDestinatario: '',
    pec: '',
    iban: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['organization'],
    queryFn: () => api.get('/api/organizations/current').then(r => r.data),
  })

  useEffect(() => {
    if (data) {
      setForm({
        codiceFiscale: data.codiceFiscale || '',
        partitaIva: data.partitaIva || '',
        regimeFiscale: data.regimeFiscale || '',
        codiceDestinatario: data.codiceDestinatario || '',
        pec: data.pec || '',
        iban: data.iban || '',
      })
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: (d: BillingData) => api.put('/api/organizations/current', d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization'] })
      toast.success('Dati di fatturazione salvati')
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dati di Fatturazione</h1>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-gray-200 bg-white p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Codice Fiscale</label>
            <input
              type="text"
              value={form.codiceFiscale}
              onChange={e => setForm(f => ({ ...f, codiceFiscale: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Partita IVA</label>
            <input
              type="text"
              value={form.partitaIva}
              onChange={e => setForm(f => ({ ...f, partitaIva: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Regime Fiscale</label>
            <select
              value={form.regimeFiscale}
              onChange={e => setForm(f => ({ ...f, regimeFiscale: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">Seleziona...</option>
              {REGIMI_FISCALI.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Codice Destinatario (SDI)</label>
            <input
              type="text"
              value={form.codiceDestinatario}
              onChange={e => setForm(f => ({ ...f, codiceDestinatario: e.target.value }))}
              maxLength={7}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">PEC</label>
            <input
              type="email"
              value={form.pec}
              onChange={e => setForm(f => ({ ...f, pec: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">IBAN</label>
            <input
              type="text"
              value={form.iban}
              onChange={e => setForm(f => ({ ...f, iban: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saveMutation.isPending ? 'Salvataggio...' : 'Salva'}
          </button>
        </div>
      </form>
    </div>
  )
}
