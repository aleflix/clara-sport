import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, Globe } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../hooks/useApi'

interface WebSettingsData {
  dominio: string
  tema: string
  colorePrimario: string
  coloreSecondario: string
  titolo: string
  descrizione: string
}

export default function WebSettings() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<WebSettingsData>({
    dominio: '',
    tema: 'moderno',
    colorePrimario: '#2563eb',
    coloreSecondario: '#1e40af',
    titolo: '',
    descrizione: '',
  })

  const { data: orgData, isLoading } = useQuery({
    queryKey: ['organization-me'],
    queryFn: () => api.get('/api/organizations/me').then(r => r.data),
  })

  useEffect(() => {
    if (orgData?.webSettings) {
      setForm({
        dominio: orgData.webSettings.dominio || '',
        tema: orgData.webSettings.tema || 'moderno',
        colorePrimario: orgData.webSettings.colorePrimario || '#2563eb',
        coloreSecondario: orgData.webSettings.coloreSecondario || '#1e40af',
        titolo: orgData.webSettings.titolo || '',
        descrizione: orgData.webSettings.descrizione || '',
      })
    }
  }, [orgData])

  const saveMutation = useMutation({
    mutationFn: (data: WebSettingsData) =>
      api.put('/api/organizations/me', { webSettings: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-me'] })
      toast.success('Impostazioni salvate')
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Impostazioni Sito Web</h1>
        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-800">Add-on</span>
      </div>

      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
        <p className="text-sm text-yellow-800">
          Il sito web e una funzionalita aggiuntiva. Contatta il supporto per attivare questa opzione per la tua organizzazione.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-gray-200 bg-white p-6">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Dominio</label>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-gray-400" />
              <input type="text" value={form.dominio} onChange={e => setForm(f => ({ ...f, dominio: e.target.value }))} placeholder="www.tuosito.it" className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Tema</label>
            <select value={form.tema} onChange={e => setForm(f => ({ ...f, tema: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
              <option value="moderno">Moderno</option>
              <option value="classico">Classico</option>
              <option value="sportivo">Sportivo</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Colore Primario</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.colorePrimario} onChange={e => setForm(f => ({ ...f, colorePrimario: e.target.value }))} className="h-10 w-10 cursor-pointer rounded border border-gray-300" />
                <input type="text" value={form.colorePrimario} onChange={e => setForm(f => ({ ...f, colorePrimario: e.target.value }))} className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Colore Secondario</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.coloreSecondario} onChange={e => setForm(f => ({ ...f, coloreSecondario: e.target.value }))} className="h-10 w-10 cursor-pointer rounded border border-gray-300" />
                <input type="text" value={form.coloreSecondario} onChange={e => setForm(f => ({ ...f, coloreSecondario: e.target.value }))} className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono" />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Titolo Sito</label>
            <input type="text" value={form.titolo} onChange={e => setForm(f => ({ ...f, titolo: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Descrizione</label>
            <textarea value={form.descrizione} onChange={e => setForm(f => ({ ...f, descrizione: e.target.value }))} rows={3} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saveMutation.isPending} className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">
              <Save className="h-4 w-4" /> {saveMutation.isPending ? 'Salvataggio...' : 'Salva'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
