import { CreditCard, FileText, Globe, Megaphone, Share2, Palette } from 'lucide-react'

interface Product {
  icon: React.ReactNode
  name: string
  description: string
  price: string
  featured?: boolean
}

const featuredProducts: Product[] = [
  {
    icon: <CreditCard size={24} />,
    name: 'Clara Pay',
    description: 'Gestisci i pagamenti online delle quote e delle iscrizioni. I genitori pagano con carta o bonifico direttamente dall\'app.',
    price: '€ 29/mese',
    featured: true,
  },
  {
    icon: <FileText size={24} />,
    name: 'Fatturazione elettronica',
    description: 'Emetti e ricevi fatture elettroniche direttamente dalla piattaforma. Integrazione completa con SDI.',
    price: '€ 19/mese',
    featured: true,
  },
  {
    icon: <Globe size={24} />,
    name: 'Clara Web',
    description: 'Un sito web professionale per la tua società sportiva. Aggiornamenti automatici, news e calendario integrato.',
    price: '€ 15/mese',
    featured: true,
  },
]

const otherServices: Product[] = [
  {
    icon: <Megaphone size={24} />,
    name: 'Comunicazioni avanzate',
    description: 'Notifiche push, SMS e email automatiche per comunicare con atleti e genitori.',
    price: '€ 9/mese',
  },
  {
    icon: <Share2 size={24} />,
    name: 'Social Media Kit',
    description: 'Template grafici personalizzati per i social media della tua società. Post automatici risultati e convocazioni.',
    price: '€ 12/mese',
  },
  {
    icon: <Palette size={24} />,
    name: 'App personalizzata',
    description: 'La tua app con il logo e i colori della società. Disponibile su App Store e Google Play.',
    price: 'Da € 49/mese',
  },
]

function ProductCard({ product }: { product: Product }) {
  return (
    <div className={`card p-6 flex flex-col ${product.featured ? 'border-blue-200 ring-1 ring-blue-100' : ''}`}>
      <div className={`p-3 rounded-lg w-fit mb-4 ${product.featured ? 'bg-[#204798]/5 text-[#204798]' : 'bg-gray-50 text-gray-600'}`}>
        {product.icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900">{product.name}</h3>
      <p className="text-sm text-gray-500 mt-2 flex-1">{product.description}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-900">{product.price}</span>
        <button className={product.featured ? 'btn-primary' : 'btn-secondary'}>
          Scopri
        </button>
      </div>
    </div>
  )
}

export default function Marketplace() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Marketplace</h1>
        <p className="text-gray-500 mt-1">Scopri i servizi aggiuntivi per la tua società</p>
      </div>

      {/* Featured */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Prodotti in evidenza</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.map(p => (
            <ProductCard key={p.name} product={p} />
          ))}
        </div>
      </div>

      {/* Other services */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Altri servizi</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {otherServices.map(p => (
            <ProductCard key={p.name} product={p} />
          ))}
        </div>
      </div>
    </div>
  )
}
