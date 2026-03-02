import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Search, FileText, Star, Eye, Download, X, Loader2, Plus, ChevronRight, Check, Info } from 'lucide-react'
import clsx from 'clsx'
import api from '../../hooks/useApi'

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

// ─── Types ───────────────────────────────────────────────────────────────────

interface Athlete {
  id: string
  nome: string
  cognome: string
  stato_conferma: 'CONFERMATO' | 'DA_CONFERMARE' | 'RIFIUTATO'
}

// ─── Generate Modal ───────────────────────────────────────────────────────────

const STEPS = ['Seleziona tesserati', 'Configura documento', 'Conferma']

function GenerateModal({ template, onClose }: { template: Template; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [step, setStep] = useState(0)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [filterConfermato, setFilterConfermato] = useState<'SI' | 'NO' | null>('SI')
  const [athleteSearch, setAthleteSearch] = useState('')
  const [showAltriFilters, setShowAltriFilters] = useState(false)
  const [note, setNote] = useState('')
  const [stagione, setStagione] = useState('2025/2026')
  // Step 2 fields
  const [importo, setImporto] = useState('')
  const [sport, setSport] = useState('Calcio')
  const [contenuto, setContenuto] = useState('')
  const [dataDoc, setDataDoc] = useState(new Date().toLocaleDateString('it-IT'))
  const [firmaDocumento, setFirmaDocumento] = useState(true)
  const [condividiDocumento, setCondividiDocumento] = useState(true)

  const { data: athletes = [], isLoading: loadingAthletes } = useQuery<Athlete[]>({
    queryKey: ['athletes', stagione],
    queryFn: () => api.get<Athlete[]>(`/athletes?stagione=${stagione}`).then(r => r.data),
  })

  const filtered = useMemo(() => {
    let list = athletes
    if (filterConfermato === 'SI') list = list.filter(a => a.stato_conferma === 'CONFERMATO')
    if (filterConfermato === 'NO') list = list.filter(a => a.stato_conferma !== 'CONFERMATO')
    if (athleteSearch.trim()) {
      const q = athleteSearch.toLowerCase()
      list = list.filter(a => `${a.nome} ${a.cognome}`.toLowerCase().includes(q))
    }
    return list
  }, [athletes, filterConfermato, athleteSearch])

  const allSelected = filtered.length > 0 && filtered.every(a => selectedIds.has(a.id))

  function toggleAll() {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (allSelected) filtered.forEach(a => next.delete(a.id))
      else filtered.forEach(a => next.add(a.id))
      return next
    })
  }

  function toggleOne(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const generateMutation = useMutation({
    mutationFn: () =>
      api.post('/documents/generate', {
        templateId: template.id,
        nome: template.nome,
        categoria: template.categoria,
        athleteIds: Array.from(selectedIds),
        note,
        importo,
        sport,
        contenuto,
        data: dataDoc,
        firmaDocumento,
        condividiDocumento,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success(`${selectedIds.size} documento/i generato/i con successo`)
      onClose()
    },
    onError: () => toast.error('Errore durante la generazione'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl" style={{ maxHeight: '90vh' }}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">{template.nome}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Steps */}
        <div className="flex items-center gap-0 border-b border-gray-100 px-6 py-4">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center">
              <div className="flex items-center gap-2">
                <div
                  className={clsx(
                    'flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold',
                    i < step ? 'bg-[#204798] text-white' : i === step ? 'bg-[#204798] text-white' : 'bg-gray-200 text-gray-500'
                  )}
                >
                  {i < step ? <Check className="h-4 w-4" /> : i + 1}
                </div>
                <span className={clsx('text-sm', i === step ? 'font-semibold text-[#204798]' : 'text-gray-400')}>{s}</span>
              </div>
              {i < STEPS.length - 1 && <ChevronRight className="mx-3 h-4 w-4 text-gray-300" />}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {/* ── Step 1: Seleziona tesserati ── */}
          {step === 0 && (
            <div className="p-6">
              <p className="mb-4 text-sm text-gray-700">
                Scegli per <strong>quali tesserati</strong> generare il documento.
              </p>

              {/* Filter bar */}
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {filterConfermato === 'SI' && (
                  <span className="flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterConfermato(null)} />
                    Confermato: Si
                  </span>
                )}
                {filterConfermato === 'NO' && (
                  <span className="flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterConfermato(null)} />
                    Confermato: No
                  </span>
                )}
                <button
                  onClick={() => setShowAltriFilters(v => !v)}
                  className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
                >
                  <Plus className="h-3 w-3" /> Altri filtri
                </button>
                {filterConfermato !== null && (
                  <button onClick={() => setFilterConfermato(null)} className="text-xs text-[#204798] hover:underline">
                    Rimuovi filtri
                  </button>
                )}
                <div className="ml-auto flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5">
                  <Search className="h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cerca..."
                    value={athleteSearch}
                    onChange={e => setAthleteSearch(e.target.value)}
                    className="w-40 text-sm outline-none placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* Extra filters */}
              {showAltriFilters && (
                <div className="mb-4 flex gap-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <div>
                    <p className="mb-1 text-xs font-medium text-gray-600">Confermato</p>
                    <div className="flex gap-2">
                      {(['SI', 'NO'] as const).map(v => (
                        <button
                          key={v}
                          onClick={() => { setFilterConfermato(filterConfermato === v ? null : v); setShowAltriFilters(false) }}
                          className={clsx('rounded-full px-3 py-1 text-xs', filterConfermato === v ? 'bg-[#204798] text-white' : 'bg-white border border-gray-300 text-gray-600')}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Select all */}
              <label className="mb-3 flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-gray-300 accent-[#204798]"
                />
                Seleziona tutti ({filtered.length})
              </label>

              {/* Athlete list */}
              {loadingAthletes ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-[#204798]" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 overflow-y-auto" style={{ maxHeight: '280px' }}>
                  {filtered.map(a => (
                    <label key={a.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 hover:text-gray-900">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(a.id)}
                        onChange={() => toggleOne(a.id)}
                        className="h-4 w-4 rounded border-gray-300 accent-[#204798]"
                      />
                      {a.cognome} {a.nome}
                    </label>
                  ))}
                  {filtered.length === 0 && (
                    <p className="col-span-2 py-6 text-center text-sm text-gray-400">Nessun tesserato trovato</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Step 2: Configura documento ── */}
          {step === 1 && (
            <div className="space-y-5 p-6">
              <p className="text-sm text-gray-700">
                Imposta i dati richiesti e la <strong>configurazione</strong> del documento.
              </p>

              {/* Info box */}
              <div className="flex gap-3 rounded-lg bg-blue-50 px-4 py-3 text-xs text-blue-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  Nel campo "Data" indicare la data di iscrizione, nel campo "Contenuto Personalizzato" inserire
                  il numero di mesi di durata dell'attività, nel campo "importo" inserire il totale che il
                  tesserato dovrà pagare nell'anno
                </p>
              </div>

              {/* Importo */}
              <div>
                <label className="mb-1 block text-sm text-gray-700">Importo</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={importo}
                    onChange={e => setImporto(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 py-2 pl-3 pr-8 text-sm"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">€</span>
                </div>
              </div>

              {/* Sport */}
              <div>
                <label className="mb-1 block text-sm text-gray-700">Sport</label>
                <select
                  value={sport}
                  onChange={e => setSport(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {['Calcio', 'Basket', 'Pallavolo', 'Tennis', 'Nuoto', 'Atletica', 'Ginnastica', 'Rugby', 'Ciclismo', 'Altro'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Contenuto personalizzato */}
              <div>
                <label className="mb-1 block text-sm text-gray-700">Contenuto personalizzato</label>
                <textarea
                  value={contenuto}
                  onChange={e => setContenuto(e.target.value)}
                  rows={4}
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              {/* Data */}
              <div>
                <label className="mb-1 block text-sm text-gray-700">Data</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={dataDoc}
                    onChange={e => setDataDoc(e.target.value)}
                    placeholder="GG/MM/AAAA"
                    className="w-full rounded-lg border border-gray-300 py-2 pl-3 pr-16 text-sm"
                  />
                  <div className="absolute right-2 flex items-center gap-1">
                    {dataDoc && (
                      <button onClick={() => setDataDoc('')} className="text-gray-400 hover:text-gray-600">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    <span className="text-gray-200">|</span>
                    <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="h-px bg-gray-100" />

              {/* Toggles */}
              <div className="space-y-4">
                <label className="flex cursor-pointer items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFirmaDocumento(v => !v)}
                    className={clsx(
                      'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
                      firmaDocumento ? 'bg-[#e91e8c]' : 'bg-gray-200'
                    )}
                  >
                    <span className={clsx('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', firmaDocumento ? 'translate-x-6' : 'translate-x-1')} />
                  </button>
                  <span className="text-sm text-gray-700">Firma il documento</span>
                  <div className="group relative">
                    <Info className="h-4 w-4 cursor-help text-gray-400" />
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-gray-800 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      Abilitando questa opzione verrà apposto automaticamente in fondo al documento il timbro e la firma della società.
                      <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-gray-800" />
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCondividiDocumento(v => !v)}
                    className={clsx(
                      'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
                      condividiDocumento ? 'bg-[#e91e8c]' : 'bg-gray-200'
                    )}
                  >
                    <span className={clsx('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', condividiDocumento ? 'translate-x-6' : 'translate-x-1')} />
                  </button>
                  <span className="text-sm text-gray-700">Condividi documento con il tesserato</span>
                  <div className="group relative">
                    <Info className="h-4 w-4 cursor-help text-gray-400" />
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-gray-800 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      Il documento generato verrà condiviso automaticamente con il tesserato via email e sarà visibile nella sua area personale.
                      <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-gray-800" />
                    </div>
                  </div>
                </label>
              </div>

              {condividiDocumento && (
                <p className="text-xs text-gray-500">
                  Una volta generato, il documento verrà inviato automaticamente all'<strong>email principale</strong> del tesserato.
                </p>
              )}
            </div>
          )}

          {/* ── Step 3: Conferma ── */}
          {step === 2 && (
            <div className="p-6">
              <p className="mb-6 text-sm text-gray-700">Controlla il riepilogo prima di generare i documenti.</p>
              <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span className="text-gray-500">Documento</span>
                  <span className="font-medium">{template.nome}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Categoria</span>
                  <span>{template.categoria}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Stagione</span>
                  <span>{stagione}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tesserati selezionati</span>
                  <span className="font-semibold text-[#204798]">{selectedIds.size}</span>
                </div>
                {note && (
                  <div className="flex justify-between gap-4">
                    <span className="text-gray-500">Note</span>
                    <span className="text-right">{note}</span>
                  </div>
                )}
              </div>
              <p className="mt-4 text-xs text-gray-400">
                Verranno generati <strong>{selectedIds.size}</strong> documento/i in formato PDF.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4">
          <span className="text-sm text-gray-500">
            {step === 0 ? `${selectedIds.size} elementi selezionati` : ''}
          </span>
          <div className="flex gap-3">
            {/* Step 0 → Avanti */}
            {step === 0 && (
              <button
                onClick={() => setStep(1)}
                disabled={selectedIds.size === 0}
                className={clsx(
                  'rounded-lg px-5 py-2 text-sm font-medium text-white transition',
                  selectedIds.size === 0 ? 'cursor-not-allowed bg-pink-300' : 'bg-[#204798] hover:bg-[#1a3c82]'
                )}
              >
                Avanti
              </button>
            )}

            {/* Step 1 → Annulla + Genera e invia */}
            {step === 1 && (
              <>
                <button onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">
                  Annulla
                </button>
                <button
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                  className="flex items-center gap-2 rounded-lg bg-[#e91e8c] px-5 py-2 text-sm font-medium text-white hover:bg-[#c41878] disabled:opacity-60"
                >
                  {generateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Genera e invia
                </button>
              </>
            )}

            {/* Step 2 → Indietro + Genera documenti */}
            {step === 2 && (
              <>
                <button onClick={() => setStep(1)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">
                  Indietro
                </button>
                <button
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                  className="flex items-center gap-2 rounded-lg bg-[#204798] px-5 py-2 text-sm font-medium text-white hover:bg-[#1a3c82] disabled:opacity-60"
                >
                  {generateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  Genera documenti
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Preview Modal ────────────────────────────────────────────────────────────

function PreviewModal({ template, onClose, onGenerate }: { template: Template; onClose: () => void; onGenerate: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl" style={{ maxHeight: '90vh' }}>
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-[#204798]" />
            <div>
              <h2 className="text-base font-semibold text-gray-900">{template.nome}</h2>
              <p className="text-xs text-gray-500">{template.categoria}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-lg rounded-lg border border-gray-200 bg-white p-8 shadow-sm font-serif text-sm text-gray-700 leading-relaxed">
            <div className="mb-6 text-center">
              <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">Associazione Sportiva</p>
              <h3 className="text-lg font-bold text-gray-900 uppercase">{template.nome}</h3>
              <div className="mt-2 h-px bg-gray-300" />
            </div>
            <p className="mb-4">Il/La sottoscritto/a <span className="inline-block w-40 border-b border-gray-400">&nbsp;</span>, nato/a a <span className="inline-block w-32 border-b border-gray-400">&nbsp;</span> il <span className="inline-block w-24 border-b border-gray-400">&nbsp;</span>,</p>
            <p className="mb-4">residente in <span className="inline-block w-48 border-b border-gray-400">&nbsp;</span>, codice fiscale <span className="inline-block w-40 border-b border-gray-400">&nbsp;</span>,</p>
            <p className="mb-6">in qualità di <span className="italic text-[#204798]">{template.categoria}</span>, con riferimento al presente documento:</p>
            <p className="mb-3 font-semibold text-gray-800">DICHIARA</p>
            <ul className="mb-6 list-disc space-y-2 pl-5 text-gray-600">
              <li>di essere a conoscenza del contenuto del presente documento;</li>
              <li>di accettare integralmente le condizioni indicate;</li>
              <li>che le informazioni fornite sono veritiere e complete.</li>
            </ul>
            <div className="mt-8 flex justify-between text-xs text-gray-500">
              <div><p>Luogo e data</p><p className="mt-6 border-t border-gray-400 pt-1 w-40">&nbsp;</p></div>
              <div className="text-right"><p>Firma</p><p className="mt-6 border-t border-gray-400 pt-1 w-40">&nbsp;</p></div>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">Chiudi</button>
          <button onClick={onGenerate} className="flex items-center gap-2 rounded-lg bg-[#204798] px-4 py-2 text-sm text-white hover:bg-[#1a3c82]">
            <Download className="h-4 w-4" /> Genera documento
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function GenerateDocuments() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('Tutti')
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [generateTemplate, setGenerateTemplate] = useState<Template | null>(null)
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null)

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
              activeCategory === cat ? 'bg-[#204798] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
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
            <div key={template.id} className="group rounded-lg border border-gray-200 bg-white p-4 transition hover:border-[#204798]/50 hover:shadow-sm">
              <div className="mb-3 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#204798]" />
                  <h3 className="text-sm font-medium text-gray-900">{template.nome}</h3>
                </div>
                <button onClick={() => toggleFavorite(template.id)} className="text-gray-300 hover:text-yellow-500">
                  <Star className={clsx('h-4 w-4', favorites.has(template.id) && 'fill-yellow-400 text-yellow-400')} />
                </button>
              </div>
              <p className="mb-3 text-xs text-gray-500">{template.categoria}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setGenerateTemplate(template)}
                  className="flex items-center gap-1 rounded-lg bg-[#204798] px-3 py-1.5 text-xs text-white hover:bg-[#1a3c82]"
                >
                  <Download className="h-3 w-3" /> Genera
                </button>
                <button
                  onClick={() => setPreviewTemplate(template)}
                  className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
                >
                  <Eye className="h-3 w-3" /> Anteprima
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Generate Modal (multi-step) */}
      {generateTemplate && (
        <GenerateModal template={generateTemplate} onClose={() => setGenerateTemplate(null)} />
      )}

      {/* Preview Modal */}
      {previewTemplate && (
        <PreviewModal
          template={previewTemplate}
          onClose={() => setPreviewTemplate(null)}
          onGenerate={() => {
            setPreviewTemplate(null)
            setGenerateTemplate(previewTemplate)
          }}
        />
      )}
    </div>
  )
}
