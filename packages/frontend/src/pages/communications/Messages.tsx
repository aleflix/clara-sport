import { MessageCircle } from 'lucide-react'

export default function Messages() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Messaggi</h1>
        <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800">Beta</span>
      </div>

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white py-20">
        <div className="rounded-full bg-[#204798]/10 p-4">
          <MessageCircle className="h-10 w-10 text-[#204798]" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-gray-900">Messaggistica in arrivo</h2>
        <p className="mt-2 max-w-sm text-center text-sm text-gray-500">
          La funzionalita di messaggistica e attualmente in fase di sviluppo.
          Presto potrai inviare messaggi diretti ai tuoi atleti, genitori e staff.
        </p>
        <p className="mt-4 text-xs text-gray-400">Funzionalita prevista per i prossimi aggiornamenti</p>
      </div>
    </div>
  )
}
