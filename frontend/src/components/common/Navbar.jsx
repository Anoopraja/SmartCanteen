import { UtensilsCrossed, ShoppingBag } from 'lucide-react'
import Brand from './Brand.jsx'

export default function Navbar({ view, setView }) {
  return (
    <header className="nav">
      <div className="nav-inner">
        <button
          className="brand-button"
          onClick={() => setView('menu')}
          aria-label="SmartCanteen home"
        >
          <Brand />
        </button>
        <nav>
          <button
            aria-label="Menu"
            className={view === 'menu' ? 'active' : ''}
            onClick={() => setView('menu')}
          >
            <UtensilsCrossed size={18} /> <span>Menu</span>
          </button>
          <button
            aria-label="My orders"
            className={view === 'orders' ? 'active' : ''}
            onClick={() => setView('orders')}
          >
            <ShoppingBag size={18} /> <span>My orders</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
