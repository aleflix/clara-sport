import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Save } from 'lucide-react'
import api from '../../hooks/useApi'

interface HistoryData {
  storia: string
  facebook: string
  instagram: string
  youtube: string
}

export default function SocialHistory() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<HistoryData>({
    storia: '',
    facebook: '',
    instagram: '',
    youtube: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['organization'],
    queryFn: () => api.get('/api/organizations/current').then(r => r.data),
  })

  useEffect(() => {
    if (data) {
      setForm({
        storia: data.storia || '',
        facebook: data.facebook || '',
        instagram: data.instagram || '',
        youtube: data.youtube || '',
      })
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: (d: HistoryData) => api.put('/api/organizations/current', d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization'] })
      toast.success('Storia sociale salvata')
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
      <h1 className="text-2xl font-bold text-gray-900">Storia Sociale</h1>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-gray-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Storia del Club</label>
          <textarea
            value={form.storia}
            onChange={e => setForm(f => ({ ...f, storia: e.target.value }))}
            rows={10}
            placeholder="Racconta la storia del tuo club..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h3 className="mb-4 text-sm font-semibold text-gray-900">Link Social per il Sito Web</h3>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Facebook</label>
              <input type="url" value={form.facebook} onChange={e => setForm(f => ({ ...f, facebook: e.target.value }))} placeholder="https://facebook.com/..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Instagram</label>
              <input type="url" value={form.instagram} onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))} placeholder="https://instagram.com/..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">YouTube</label>
              <input type="url" value={form.youtube} onChange={e => setForm(f => ({ ...f, youtube: e.target.value }))} placeholder="https://youtube.com/..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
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
