import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Printer, FileText } from 'lucide-react'
import api from '../../../hooks/useApi'

interface PrintTemplate {
  id: string
  nome: string
  descrizione: string
  tipo: string
}

const TEMPLATES = [
  { id: 'libro-cassa', nome: 'Libro Cassa', descrizione: 'Registro di tutte le entrate e uscite in contanti', tipo: 'cassa' },
  { id: 'registro-entrate', nome: 'Registro Entrate', descrizione: 'Elenco completo di tutte le entrate nel periodo selezionato', tipo: 'entrate' },
  { id: 'registro-uscite', nome: 'Registro Uscite', descrizione: 'Elenco completo di tutte le uscite nel periodo selezionato', tipo: 'uscite' },
  { id: 'bilancio-generale', nome: 'Bilancio Generale', descrizione: 'Riepilogo completo entrate, uscite e saldi per periodo', tipo: 'bilancio' },
  { id: 'rendiconto', nome: 'Rendiconto Finanziario', descrizione: 'Rendiconto finanziario annuale per assemblea soci', tipo: 'rendiconto' },
]

export default function Prints() {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date()
    d.setMonth(0, 1)
    return d.toISOString().split('T')[0]
  })
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0])
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)

  const { data: customTemplates = [] } = useQuery<PrintTemplate[]>({
    queryKey: ['print-templates'],
    queryFn: () => api.get('/api/reports/templates').then(r => r.data),
  })

  const allTemplates = [...TEMPLATES, ...customTemplates]

  const handlePrint = async (templateId: string) => {
    try {
      setSelectedTemplate(templateId)
      const res = await api.get(`/api/reports/print/${templateId}?dataFrom=${dateFrom}&dataTo=${dateTo}`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/html' }))
      const printWindow = window.open(url, '_blank')
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print()
        }
      }
    } catch {
      toast.error('Errore nella generazione del report')
    } finally {
      setSelectedTemplate(null)
    }
  }

  const handleDownloadPdf = async (templateId: string) => {
    try {
      setSelectedTemplate(templateId)
      const res = await api.get(`/api/reports/print/${templateId}/pdf?dataFrom=${dateFrom}&dataTo=${dateTo}`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${templateId}-${dateFrom}-${dateTo}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      toast.error('Errore nel download del PDF')
    } finally {
      setSelectedTemplate(null)
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Stampe</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Da:</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">A:</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {allTemplates.map((template) => (
          <div key={template.id} className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 bg-blue-50 rounded-lg">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{template.nome}</h3>
                <p className="text-sm text-gray-500 mt-1">{template.descrizione}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handlePrint(template.id)}
                disabled={selectedTemplate === template.id}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
              >
                <Printer className="w-4 h-4" />
                {selectedTemplate === template.id ? 'Generazione...' : 'Stampa'}
              </button>
              <button
                onClick={() => handleDownloadPdf(template.id)}
                disabled={selectedTemplate === template.id}
                className="flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 text-sm"
              >
                PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
