import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Save, Upload } from 'lucide-react'
import api from '../../hooks/useApi'

interface OrgGeneral {
  ragioneSociale: string
  tipoSocieta: string
  logo: string
  coloriSociali: string
  denominazione: string
  annoFondazione: string
  sportPraticati: string[]
}

const TIPI_SOCIETA = ['ASD', 'SSD', 'Cooperativa', 'Associazione', 'Altro']

export default function General() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<OrgGeneral>({
    ragioneSociale: '',
    tipoSocieta: 'ASD',
    logo: '',
    coloriSociali: '',
    denominazione: '',
    annoFondazione: '',
    sportPraticati: [],
  })
  const [sportInput, setSportInput] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['organization'],
    queryFn: () => api.get('/api/organizations/current').then(r => r.data),
  })

  useEffect(() => {
    if (data) {
      setForm({
        ragioneSociale: data.ragioneSociale || '',
        tipoSocieta: data.tipoSocieta || 'ASD',
        logo: data.logo || '',
        coloriSociali: data.coloriSociali || '',
        denominazione: data.denominazione || '',
        annoFondazione: data.annoFondazione || '',
        sportPraticati: data.sportPraticati || [],
      })
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: (d: OrgGeneral) => api.put('/api/organizations/current', d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization'] })
      toast.success('Dati generali salvati')
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onloadend = () => setForm(f => ({ ...f, logo: reader.result as string }))
    reader.readAsDataURL(file)
  }

  const addSport = () => {
    const s = sportInput.trim()
    if (s && !form.sportPraticati.includes(s)) {
      setForm(f => ({ ...f, sportPraticati: [...f.sportPraticati, s] }))
      setSportInput('')
    }
  }

  const removeSport = (sport: string) => {
    setForm(f => ({ ...f, sportPraticati: f.sportPraticati.filter(s => s !== sport) }))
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dati Generali</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-gray-200 bg-white p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Ragione Sociale</label>
            <input
              type="text"
              value={form.ragioneSociale}
              onChange={e => setForm(f => ({ ...f, ragioneSociale: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Tipo Societa</label>
            <select
              value={form.tipoSocieta}
              onChange={e => setForm(f => ({ ...f, tipoSocieta: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {TIPI_SOCIETA.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Denominazione</label>
            <input
              type="text"
              value={form.denominazione}
              onChange={e => setForm(f => ({ ...f, denominazione: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Anno di Fondazione</label>
            <input
              type="text"
              value={form.annoFondazione}
              onChange={e => setForm(f => ({ ...f, annoFondazione: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Colori Sociali</label>
            <input
              type="text"
              value={form.coloriSociali}
              onChange={e => setForm(f => ({ ...f, coloriSociali: e.target.value }))}
              placeholder="es. Bianco, Rosso"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Logo</label>
            <div className="flex items-center gap-4">
              {form.logo && (
                <img src={form.logo} alt="Logo" className="h-16 w-16 rounded-lg object-contain border border-gray-200" />
              )}
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
                <Upload className="h-4 w-4" /> Carica Logo
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Sport Praticati</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={sportInput}
              onChange={e => setSportInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSport())}
              placeholder="Aggiungi sport..."
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <button type="button" onClick={addSport} className="rounded-lg bg-gray-100 px-4 py-2 text-sm hover:bg-gray-200">
              Aggiungi
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {form.sportPraticati.map(s => (
              <span key={s} className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-800">
                {s}
                <button type="button" onClick={() => removeSport(s)} className="text-blue-600 hover:text-blue-800">&times;</button>
              </span>
            ))}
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
