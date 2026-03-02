import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard', { replace: true })
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Credenziali non valide')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Pannello sinistro — brand */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center bg-[#204798] px-12 relative overflow-hidden">
        {/* Decorazione geometrica — doppia V stilizzata */}
        <div className="absolute inset-0 opacity-5">
          <svg viewBox="0 0 400 400" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,0 200,400 400,0 350,0 200,320 50,0" fill="white" />
            <polygon points="60,0 200,280 340,0 290,0 200,240 110,0" fill="white" />
          </svg>
        </div>
        <div className="relative z-10 text-center">
          {/* Logo doppia V */}
          <div className="flex items-center justify-center mb-10">
            <img src="/vero_volley_logo.png" alt="Vero Volley" className="h-48 w-auto object-contain" />
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight leading-tight">
            Clara Sport <span className="text-[#F5333F]">×</span> Vero Volley
          </h1>
          <p className="mt-3 text-white/60 text-base font-medium tracking-widest uppercase">
            Driven by Values
          </p>
          <div className="mt-12 flex items-center gap-3 justify-center">
            <div className="w-8 h-0.5 bg-[#F5333F]" />
            <p className="text-white/50 text-sm">Gestionale sportivo</p>
            <div className="w-8 h-0.5 bg-[#F5333F]" />
          </div>
        </div>
        {/* Accent bar in basso */}
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#F5333F]" />
      </div>

      {/* Pannello destro — form */}
      <div className="flex-1 flex flex-col items-center justify-center bg-white px-6 py-12">
        {/* Header mobile */}
        <div className="lg:hidden text-center mb-10">
          <div className="flex items-center justify-center mb-4">
            <img src="/vero_volley_logo.png" alt="Vero Volley" className="h-14 w-auto object-contain" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Clara Sport</h1>
          <p className="text-gray-400 text-sm mt-1 tracking-widest uppercase">Driven by Values</p>
        </div>

        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Accedi</h2>
            <p className="text-gray-500 text-sm mt-1">Inserisci le tue credenziali per continuare</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#204798] focus:border-transparent bg-gray-50 placeholder:text-gray-400 transition"
                placeholder="nome@società.it"
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#204798] focus:border-transparent bg-gray-50 placeholder:text-gray-400 transition"
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#204798] hover:bg-[#1a3c82] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              ) : (
                'Accedi'
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} Clara Sport · Tutti i diritti riservati
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
