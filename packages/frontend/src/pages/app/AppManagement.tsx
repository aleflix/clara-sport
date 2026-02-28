import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Search, Smartphone, UserCheck, UserX, Mail, AlertCircle, ExternalLink } from 'lucide-react'
import api from '../../hooks/useApi'

interface AppAccount {
  id: string
  nome: string
  cognome: string
  email: string
  ruolo?: string
  gruppoId?: string
  gruppoNome?: string
  stato: 'attivo' | 'invitato' | 'inattivo'
  ultimoAccesso: string
}

export default function AppManagement() {
  const [search, setSearch] = useState('')
  const [filterStato, setFilterStato] = useState('')
  const [filterRuolo, setFilterRuolo] = useState('')
  const [filterGruppo, setFilterGruppo] = useState('')

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['app-accounts'],
    queryFn: () => api.get<AppAccount[]>('/api/app-accounts').then(r => r.data),
  })

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: () => api.get<{ id: string; nome: string }[]>('/api/groups').then(r => r.data),
  })

  const stats = useMemo(() => ({
    attivi: accounts.filter(a => a.stato === 'attivo').length,
    invitati: accounts.filter(a => a.stato === 'invitato').length,
    inattivi: accounts.filter(a => a.stato === 'inattivo').length,
    senzaEmail: accounts.filter(a => !a.email).length,
  }), [accounts])

  const filtered = useMemo(() =>
    accounts.filter(a =>
      (!filterStato || a.stato === filterStato) &&
      (!filterRuolo || a.ruolo === filterRuolo) &&
      (!filterGruppo || a.gruppoId === filterGruppo) &&
      (!search || `${a.nome} ${a.cognome} ${a.email}`.toLowerCase().includes(search.toLowerCase()))
    ), [accounts, filterStato, filterRuolo, filterGruppo, search])

  const handleInvite = (account: AppAccount) => {
    toast.success(`Invito inviato a ${account.email}`)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Gestione App</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div onClick={() => setFilterStato(filterStato === 'attivo' ? '' : 'attivo')} className={`cursor-pointer rounded-lg border p-4 ${filterStato === 'attivo' ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'}`}>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2"><UserCheck className="h-5 w-5 text-green-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.attivi}</p>
              <p className="text-sm text-gray-500">Account Attivi</p>
            </div>
          </div>
        </div>
        <div onClick={() => setFilterStato(filterStato === 'invitato' ? '' : 'invitato')} className={`cursor-pointer rounded-lg border p-4 ${filterStato === 'invitato' ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200 bg-white'}`}>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-yellow-100 p-2"><Mail className="h-5 w-5 text-yellow-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.invitati}</p>
              <p className="text-sm text-gray-500">Invitati</p>
            </div>
          </div>
        </div>
        <div onClick={() => setFilterStato(filterStato === 'inattivo' ? '' : 'inattivo')} className={`cursor-pointer rounded-lg border p-4 ${filterStato === 'inattivo' ? 'border-red-500 bg-red-50' : 'border-gray-200 bg-white'}`}>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-100 p-2"><UserX className="h-5 w-5 text-red-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.inattivi}</p>
              <p className="text-sm text-gray-500">Inattivi</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-orange-100 p-2"><AlertCircle className="h-5 w-5 text-orange-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.senzaEmail}</p>
              <p className="text-sm text-gray-500">Senza Email</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Cerca per nome o email..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm" />
        </div>
        <select value={filterRuolo} onChange={e => setFilterRuolo(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">Tutti i ruoli</option>
          <option value="ATLETA">Atleta</option>
          <option value="GENITORE">Genitore</option>
          <option value="STAFF">Staff</option>
        </select>
        <select value={filterGruppo} onChange={e => setFilterGruppo(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">Tutti i gruppi</option>
          {groups.map(g => <option key={g.id} value={g.id}>{g.nome}</option>)}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <a href="https://apps.apple.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800">
          <ExternalLink className="h-4 w-4" /> App Store (iOS)
        </a>
        <a href="https://play.google.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800">
          <ExternalLink className="h-4 w-4" /> Google Play (Android)
        </a>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-500">Nessun account trovato</div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Email</th>
                <th className="px-6 py-3 text-center text-xs font-medium uppercase text-gray-500">Stato</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Ultimo Accesso</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filtered.map(account => (
                <tr key={account.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{account.cognome} {account.nome}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{account.email || <span className="italic text-gray-400">Nessuna email</span>}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                      account.stato === 'attivo' ? 'bg-green-100 text-green-800' :
                      account.stato === 'invitato' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {account.stato === 'attivo' ? 'Attivo' : account.stato === 'invitato' ? 'Invitato' : 'Inattivo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {account.ultimoAccesso ? new Date(account.ultimoAccesso).toLocaleDateString('it-IT') : '—'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {account.stato !== 'attivo' && (
                      <button onClick={() => handleInvite(account)} className="text-sm text-blue-600 hover:text-blue-800">
                        Invita
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
