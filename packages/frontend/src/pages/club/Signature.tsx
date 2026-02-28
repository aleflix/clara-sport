import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Upload, Save, Trash2 } from 'lucide-react'
import api from '../../hooks/useApi'

export default function Signature() {
  const queryClient = useQueryClient()
  const [firma, setFirma] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['organization'],
    queryFn: () => api.get('/api/organizations/current').then(r => r.data),
  })

  useEffect(() => {
    if (data?.firmaPresidente) {
      setFirma(data.firmaPresidente)
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: (firmaPresidente: string) => api.put('/api/organizations/current', { firmaPresidente }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization'] })
      toast.success('Firma salvata')
    },
    onError: () => toast.error('Errore nel salvataggio'),
  })

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onloadend = () => setFirma(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    saveMutation.mutate(firma)
  }

  const handleRemove = () => {
    setFirma('')
    saveMutation.mutate('')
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
      <h1 className="text-2xl font-bold text-gray-900">Firma Digitale Presidente</h1>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        {firma ? (
          <div className="space-y-4">
            <div className="flex justify-center rounded-lg border border-gray-200 bg-gray-50 p-8">
              <img src={firma} alt="Firma Presidente" className="max-h-40 object-contain" />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={handleRemove} className="flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                <Trash2 className="h-4 w-4" /> Rimuovi
              </button>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
                <Upload className="h-4 w-4" /> Sostituisci
                <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              </label>
              <button
                onClick={handleSave}
                disabled={saveMutation.isPending}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saveMutation.isPending ? 'Salvataggio...' : 'Salva'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-12">
            <div className="rounded-full bg-gray-100 p-4">
              <Upload className="h-8 w-8 text-gray-400" />
            </div>
            <p className="text-sm text-gray-500">Nessuna firma caricata</p>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
              <Upload className="h-4 w-4" /> Carica Firma
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        )}
      </div>
    </div>
  )
}
