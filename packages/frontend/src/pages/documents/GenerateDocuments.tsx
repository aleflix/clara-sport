import { useState, useMemo } from 'react'
import { Search, FileText, Star, Eye, Download } from 'lucide-react'
import clsx from 'clsx'

interface Template {
  id: string
  nome: string
  categoria: string
  descrizione?: string
}

const CATEGORIES = [
  'Tutti',
  'Personalizzati',
  'Verificati',
  'Riforma dello Sport',
  'Autorizzazioni',
  'Dichiarazioni Fiscali',
  'Certificazioni',
  'Iscrizioni',
  'Privacy GDPR',
  'Visite Mediche',
  'Altri',
]

const TEMPLATES: Template[] = [
  // Personalizzati
  { id: '1', nome: 'Modello Personalizzato 1', categoria: 'Personalizzati' },
  { id: '2', nome: 'Modello Personalizzato 2', categoria: 'Personalizzati' },
  // Verificati
  { id: '3', nome: 'Certificato di Iscrizione', categoria: 'Verificati' },
  { id: '4', nome: 'Attestato di Frequenza', categoria: 'Verificati' },
  { id: '5', nome: 'Certificato di Appartenenza', categoria: 'Verificati' },
  { id: '6', nome: 'Lettera di Presentazione Atleta', categoria: 'Verificati' },
  { id: '7', nome: 'Attestato Partecipazione Evento', categoria: 'Verificati' },
  { id: '8', nome: 'Certificato Merito Sportivo', categoria: 'Verificati' },
  // Riforma dello Sport
  { id: '9', nome: 'Contratto Sportivo Dilettante', categoria: 'Riforma dello Sport' },
  { id: '10', nome: 'Accordo Volontariato Sportivo', categoria: 'Riforma dello Sport' },
  { id: '11', nome: 'Comunicazione Rapporto Lavoro Sportivo', categoria: 'Riforma dello Sport' },
  { id: '12', nome: 'Modello Co.Co.Co. Sportivo', categoria: 'Riforma dello Sport' },
  { id: '13', nome: 'Dichiarazione Attività Sportiva Dilettantistica', categoria: 'Riforma dello Sport' },
  { id: '14', nome: 'Registro Volontari', categoria: 'Riforma dello Sport' },
  { id: '15', nome: 'Statuto Associazione Sportiva', categoria: 'Riforma dello Sport' },
  { id: '16', nome: 'Regolamento Interno ASD', categoria: 'Riforma dello Sport' },
  // Autorizzazioni
  { id: '17', nome: 'Autorizzazione Uscita Minore', categoria: 'Autorizzazioni' },
  { id: '18', nome: 'Autorizzazione Trasporto Minore', categoria: 'Autorizzazioni' },
  { id: '19', nome: 'Autorizzazione Trasferta', categoria: 'Autorizzazioni' },
  { id: '20', nome: 'Autorizzazione Utilizzo Immagine', categoria: 'Autorizzazioni' },
  { id: '21', nome: 'Autorizzazione Foto/Video Minore', categoria: 'Autorizzazioni' },
  { id: '22', nome: 'Autorizzazione Attività Sportiva Minore', categoria: 'Autorizzazioni' },
  { id: '23', nome: 'Delega Ritiro Minore', categoria: 'Autorizzazioni' },
  { id: '24', nome: 'Autorizzazione Somministrazione Farmaci', categoria: 'Autorizzazioni' },
  { id: '25', nome: 'Autorizzazione Uso Dati Personali', categoria: 'Autorizzazioni' },
  { id: '26', nome: 'Liberatoria Responsabilità', categoria: 'Autorizzazioni' },
  // Dichiarazioni Fiscali
  { id: '27', nome: 'Ricevuta Quota Associativa', categoria: 'Dichiarazioni Fiscali' },
  { id: '28', nome: 'Ricevuta Corrispettivo Specifico', categoria: 'Dichiarazioni Fiscali' },
  { id: '29', nome: 'Dichiarazione Compensi Sportivi', categoria: 'Dichiarazioni Fiscali' },
  { id: '30', nome: 'Modello CU Compensi Sportivi', categoria: 'Dichiarazioni Fiscali' },
  { id: '31', nome: 'Nota di Debito', categoria: 'Dichiarazioni Fiscali' },
  { id: '32', nome: 'Registro Entrate/Uscite', categoria: 'Dichiarazioni Fiscali' },
  { id: '33', nome: 'Rendiconto Finanziario Annuale', categoria: 'Dichiarazioni Fiscali' },
  { id: '34', nome: 'Dichiarazione Detraibilità Spese', categoria: 'Dichiarazioni Fiscali' },
  { id: '35', nome: 'Modello EAS', categoria: 'Dichiarazioni Fiscali' },
  { id: '36', nome: 'Bilancio Associazione', categoria: 'Dichiarazioni Fiscali' },
  // Certificazioni
  { id: '37', nome: 'Certificato Idoneità Sportiva Agonistica', categoria: 'Certificazioni' },
  { id: '38', nome: 'Certificato Idoneità Sportiva Non Agonistica', categoria: 'Certificazioni' },
  { id: '39', nome: 'Certificato Buona Salute', categoria: 'Certificazioni' },
  { id: '40', nome: 'Certificato Medico Attività Ludico-Motoria', categoria: 'Certificazioni' },
  { id: '41', nome: 'Attestato Qualifica Tecnica', categoria: 'Certificazioni' },
  { id: '42', nome: 'Certificato Primo Soccorso', categoria: 'Certificazioni' },
  { id: '43', nome: 'Attestato Corso Formazione', categoria: 'Certificazioni' },
  { id: '44', nome: 'Certificato Assicurativo', categoria: 'Certificazioni' },
  // Iscrizioni
  { id: '45', nome: 'Modulo Iscrizione Atleta', categoria: 'Iscrizioni' },
  { id: '46', nome: 'Modulo Iscrizione Minore', categoria: 'Iscrizioni' },
  { id: '47', nome: 'Modulo Rinnovo Iscrizione', categoria: 'Iscrizioni' },
  { id: '48', nome: 'Modulo Pre-Iscrizione', categoria: 'Iscrizioni' },
  { id: '49', nome: 'Modulo Iscrizione Corso', categoria: 'Iscrizioni' },
  { id: '50', nome: 'Modulo Iscrizione Camp Estivo', categoria: 'Iscrizioni' },
  { id: '51', nome: 'Modulo Iscrizione Evento', categoria: 'Iscrizioni' },
  { id: '52', nome: 'Modulo Iscrizione Socio', categoria: 'Iscrizioni' },
  { id: '53', nome: 'Scheda Anagrafica Atleta', categoria: 'Iscrizioni' },
  { id: '54', nome: 'Domanda Ammissione Socio', categoria: 'Iscrizioni' },
  // Privacy GDPR
  { id: '55', nome: 'Informativa Privacy Atleti', categoria: 'Privacy GDPR' },
  { id: '56', nome: 'Informativa Privacy Minori', categoria: 'Privacy GDPR' },
  { id: '57', nome: 'Informativa Privacy Sito Web', categoria: 'Privacy GDPR' },
  { id: '58', nome: 'Consenso Trattamento Dati', categoria: 'Privacy GDPR' },
  { id: '59', nome: 'Consenso Marketing', categoria: 'Privacy GDPR' },
  { id: '60', nome: 'Registro Trattamenti Dati', categoria: 'Privacy GDPR' },
  { id: '61', nome: 'Nomina Responsabile Trattamento', categoria: 'Privacy GDPR' },
  { id: '62', nome: 'Nomina Incaricato Trattamento', categoria: 'Privacy GDPR' },
  { id: '63', nome: 'Informativa Videosorveglianza', categoria: 'Privacy GDPR' },
  { id: '64', nome: 'Policy Cookie', categoria: 'Privacy GDPR' },
  { id: '65', nome: 'DPIA Valutazione Impatto', categoria: 'Privacy GDPR' },
  // Visite Mediche
  { id: '66', nome: 'Richiesta Visita Medica Agonistica', categoria: 'Visite Mediche' },
  { id: '67', nome: 'Richiesta Visita Medica Non Agonistica', categoria: 'Visite Mediche' },
  { id: '68', nome: 'Scheda Anamnesi Sportiva', categoria: 'Visite Mediche' },
  { id: '69', nome: 'Dichiarazione Stato di Salute', categoria: 'Visite Mediche' },
  { id: '70', nome: 'Promemoria Scadenza Visita Medica', categoria: 'Visite Mediche' },
  { id: '71', nome: 'Consenso Informato Visita Medica', categoria: 'Visite Mediche' },
  { id: '72', nome: 'Registro Visite Mediche', categoria: 'Visite Mediche' },
  { id: '73', nome: 'Certificato Medico Scadenze', categoria: 'Visite Mediche' },
  // Altri
  { id: '74', nome: 'Verbale Assemblea Soci', categoria: 'Altri' },
  { id: '75', nome: 'Verbale Consiglio Direttivo', categoria: 'Altri' },
  { id: '76', nome: 'Convocazione Assemblea', categoria: 'Altri' },
  { id: '77', nome: 'Lettera Comunicazione Genitori', categoria: 'Altri' },
  { id: '78', nome: 'Regolamento Impianto Sportivo', categoria: 'Altri' },
  { id: '79', nome: 'Codice Etico', categoria: 'Altri' },
  { id: '80', nome: 'Codice di Condotta', categoria: 'Altri' },
  { id: '81', nome: 'Piano Sicurezza Impianto', categoria: 'Altri' },
  { id: '82', nome: 'Registro Presenze', categoria: 'Altri' },
  { id: '83', nome: 'Modello Delega', categoria: 'Altri' },
  { id: '84', nome: 'Contratto Sponsorizzazione', categoria: 'Altri' },
  { id: '85', nome: 'Convenzione Ente Pubblico', categoria: 'Altri' },
]

export default function GenerateDocuments() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('Tutti')
  const [favorites, setFavorites] = useState<Set<string>>(new Set())

  const filtered = useMemo(() => {
    let result = TEMPLATES
    if (activeCategory !== 'Tutti') result = result.filter(t => t.categoria === activeCategory)
    if (search) result = result.filter(t => t.nome.toLowerCase().includes(search.toLowerCase()))
    return result
  }, [search, activeCategory])

  function toggleFavorite(id: string) {
    setFavorites(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleGenerate(template: Template) {
    // Placeholder: would trigger document generation
    alert(`Generazione documento: ${template.nome}`)
  }

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Tutti: TEMPLATES.length }
    for (const t of TEMPLATES) {
      counts[t.categoria] = (counts[t.categoria] || 0) + 1
    }
    return counts
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Genera Documenti</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Cerca modello..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={clsx(
              'rounded-full px-3 py-1.5 text-sm font-medium transition',
              activeCategory === cat ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {cat} ({categoryCounts[cat] || 0})
          </button>
        ))}
      </div>

      {/* Template grid */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun modello trovato</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(template => (
            <div key={template.id} className="group rounded-lg border border-gray-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm">
              <div className="mb-3 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-500" />
                  <h3 className="text-sm font-medium text-gray-900">{template.nome}</h3>
                </div>
                <button onClick={() => toggleFavorite(template.id)} className="text-gray-300 hover:text-yellow-500">
                  <Star className={clsx('h-4 w-4', favorites.has(template.id) && 'fill-yellow-400 text-yellow-400')} />
                </button>
              </div>
              <p className="mb-3 text-xs text-gray-500">{template.categoria}</p>
              <div className="flex gap-2">
                <button onClick={() => handleGenerate(template)} className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700">
                  <Download className="h-3 w-3" /> Genera
                </button>
                <button className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50">
                  <Eye className="h-3 w-3" /> Anteprima
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
