import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Save } from 'lucide-react'
import api from '../../hooks/useApi'

interface ContactsData {
  sedeLegale: string
  sedeOperativa: string
  email: string
  telefono: string
  sitoWeb: string
}

export default function Contacts() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ContactsData>({
    sedeLegale: '',
    sedeOperativa: '',
    email: '',
    telefono: '',
    sitoWeb: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['organization'],
    queryFn: () => api.get('/api/organizations/current').then(r => r.data),
  })

  useEffect(() => {
    if (data) {
      setForm({
        sedeLegale: data.sedeLegale || '',
        sedeOperativa: data.sedeOperativa || '',
        email: data.email || '',
        telefono: data.telefono || '',
        sitoWeb: data.sitoWeb || '',
      })
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: (d: ContactsData) => api.put('/api/organizations/current', d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization'] })
      toast.success('Contatti salvati')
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
      <h1 className="text-2xl font-bold text-gray-900">Contatti</h1>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-gray-200 bg-white p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium text-gray-700">Sede Legale</label>
            <input
              type="text"
              value={form.sedeLegale}
              onChange={e => setForm(f => ({ ...f, sedeLegale: e.target.value }))}
              placeholder="Via, Numero, CAP, Citta, Provincia"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium text-gray-700">Sede Operativa</label>
            <input
              type="text"
              value={form.sedeOperativa}
              onChange={e => setForm(f => ({ ...f, sedeOperativa: e.target.value }))}
              placeholder="Via, Numero, CAP, Citta, Provincia"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Telefono</label>
            <input
              type="tel"
              value={form.telefono}
              onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium text-gray-700">Sito Web</label>
            <input
              type="url"
              value={form.sitoWeb}
              onChange={e => setForm(f => ({ ...f, sitoWeb: e.target.value }))}
              placeholder="https://"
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
