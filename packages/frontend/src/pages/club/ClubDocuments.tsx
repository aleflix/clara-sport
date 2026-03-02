import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Upload, Trash2, FileText, Download } from 'lucide-react'
import api from '../../hooks/useApi'

interface Doc {
  id: string
  nome: string
  tipo: string
  url: string
  dataCaricamento: string
}

const TIPI_DOCUMENTO = ['Statuto', 'Atto Costitutivo', 'Visura Camerale', 'Altro']

export default function ClubDocuments() {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [tipoUpload, setTipoUpload] = useState(TIPI_DOCUMENTO[0])

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['club-documents'],
    queryFn: () => api.get<Doc[]>('/documents?category=club').then(r => r.data),
  })

  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) =>
      api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['club-documents'] })
      toast.success('Documento caricato')
    },
    onError: () => toast.error('Errore nel caricamento'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['club-documents'] })
      toast.success('Documento eliminato')
    },
    onError: () => toast.error('Errore nella cancellazione'),
  })

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    formData.append('tipo', tipoUpload)
    formData.append('category', 'club')
    uploadMutation.mutate(formData)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Documenti Societari</h1>
      </div>

      <div className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4">
        <select
          value={tipoUpload}
          onChange={e => setTipoUpload(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {TIPI_DOCUMENTO.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82]">
          <Upload className="h-4 w-4" />
          {uploadMutation.isPending ? 'Caricamento...' : 'Carica Documento'}
          <input ref={fileInputRef} type="file" onChange={handleUpload} className="hidden" />
        </label>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#204798]" />
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">
          Nessun documento caricato
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map(doc => (
            <div key={doc.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <FileText className="h-8 w-8 text-[#204798]" />
                <div>
                  <p className="text-sm font-medium text-gray-900">{doc.nome}</p>
                  <p className="text-xs text-gray-500">{doc.tipo} — {new Date(doc.dataCaricamento).toLocaleDateString('it-IT')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-[#204798]">
                  <Download className="h-4 w-4" />
                </a>
                <button
                  onClick={() => { if (confirm(`Eliminare "${doc.nome}"?`)) deleteMutation.mutate(doc.id) }}
                  className="text-gray-400 hover:text-[#F5333F]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
