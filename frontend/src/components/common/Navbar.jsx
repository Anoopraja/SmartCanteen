import {
  UtensilsCrossed,
  ShoppingBag,
  Printer,
  UserRound,
  LogIn,
  LogOut,
  LayoutDashboard,
} from 'lucide-react'
import Brand from './Brand.jsx'

export default function Navbar({
  user,
  view,
  setView,
  onLogin,
  onProfile,
  onLogout,
}) {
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
          {user && user.role !== 'student' ? (
            <button
              aria-label="Workspace"
              className={view === 'workspace' ? 'active' : ''}
              onClick={() => setView('workspace')}
            >
              <LayoutDashboard size={18} /> <span>Workspace</span>
            </button>
          ) : (
            <>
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
              <button
                aria-label="Print service"
                className={view === 'prints' ? 'active' : ''}
                onClick={() => setView('prints')}
              >
                <Printer size={18} /> <span>Prints</span>
              </button>
            </>
          )}
        </nav>
        <div className="nav-account">
          {user ? (
            <>
              <button className="secondary" onClick={onProfile}>
                <UserRound size={17} /> <span>{user.name}</span>
              </button>
              <button
                className="icon-btn"
                aria-label="Sign out"
                title="Sign out"
                onClick={onLogout}
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <button className="primary" onClick={onLogin}>
              <LogIn size={17} /> <span>Sign in</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
