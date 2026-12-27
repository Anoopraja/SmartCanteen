import { useEffect, useState } from 'react'
import {
  UtensilsCrossed,
  UserRound,
  ShoppingBag,
  ChevronRight,
  Search,
  RefreshCw,
} from 'lucide-react'
import { money } from '../utils/format.js'
import { api } from '../api/client.js'
import Empty from '../components/common/Empty.jsx'
import ErrorBox from '../components/common/ErrorBox.jsx'
import Modal from '../components/common/Modal.jsx'
import OrderCard from '../components/student/OrderCard.jsx'
import Cart from '../components/student/Cart.jsx'
import Hero from '../components/student/Hero.jsx'
import FoodCard from '../components/student/FoodCard.jsx'

export default function StudentPage({
  user,
  menu,
  reloadMenu,
  notify,
  auth,
  view,
  setView,
}) {
  const [category, setCategory] = useState('All'),
    [query, setQuery] = useState(''),
    [cart, setCart] = useState({}),
    [note, setNote] = useState(''),
    [orders, setOrders] = useState([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [showCart, setShowCart] = useState(false)
  const cartItems = Object.entries(cart)
    .map(([id, qty]) => ({ m: menu.find((i) => i.id === id), id, qty }))
    .filter((i) => i.m)
  const count = cartItems.reduce((n, i) => n + i.qty, 0),
    total = cartItems.reduce((n, i) => n + i.qty * i.m.price, 0)
  const visible = menu.filter(
    (i) =>
      (category === 'All' || i.category === category) &&
      ('' + i.name + ' ' + i.description)
        .toLowerCase()
        .includes(query.toLowerCase()),
  )
  async function loadOrders() {
    if (!user) {
      setOrders([])
      return
    }
    try {
      setOrders((await api('/orders')).orders)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    if (view === 'orders') loadOrders()
  }, [view, user?.id])
  function change(id, delta) {
    setCart((p) => {
      const n = Math.min(10, Math.max(0, (p[id] || 0) + delta))
      const next = { ...p }
      if (n) next[id] = n
      else delete next[id]
      return next
    })
  }
  async function place() {
    if (!count) return
    if (!user) {
      auth()
      return
    }
    setBusy(true)
    setError('')
    try {
      const { order } = await api('/orders', {
        method: 'POST',
        body: {
          items: cartItems.map(({ id, qty }) => ({ id, qty })),
          note,
        },
      })
      setOrders((current) => [order, ...current])
      setCart({})
      setNote('')
      setShowCart(false)
      setView('orders')
      notify('Order placed.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function cancel(id) {
    if (!confirm('Cancel this order?')) return
    try {
      await api('/orders/' + id + '/cancel', { method: 'POST' })
      await loadOrders()
      notify('Order cancelled.')
    } catch (e) {
      setError(e.message)
    }
  }
  const cartContent = (
    <Cart
      {...{
        cartItems,
        count,
        total,
        change,
        note,
        setNote,
        error,
        busy,
        user,
        place,
      }}
    />
  )
  return (
    <main className="student-main">
      {view === 'orders' ? (
        <section>
          <div className="section-heading">
            <div>
              <div className="eyebrow">FROM HOSTEL TO COUNTER</div>
              <h1>My orders</h1>
              <p>Track your food in real time. No unnecessary trips.</p>
            </div>
            <button
              className="secondary"
              onClick={() => {
                setView('menu')
                setError('')
              }}
            >
              <UtensilsCrossed size={18} /> Browse menu
            </button>
          </div>
          <ErrorBox message={error} />
          {!user ? (
            <Empty
              icon={UserRound}
              title="Sign in to track your orders"
              body="Your order history and live updates will appear here."
              action={
                <button className="primary" onClick={auth}>
                  Sign in
                </button>
              }
            />
          ) : orders.length === 0 ? (
            <Empty
              title="No orders yet"
              body="Your next campus meal is just a few taps away."
              action={
                <button className="primary" onClick={() => setView('menu')}>
                  Explore menu
                </button>
              }
            />
          ) : (
            <div className="order-list">
              {orders.map((o) => (
                <OrderCard key={o.id} order={o} onCancel={cancel} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <Hero />
          <section className="menu-layout" id="menu">
            <div className="menu-main">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">FRESH FROM THE KITCHEN</div>
                  <h2>Today’s menu</h2>
                  <p>Made for campus cravings.</p>
                </div>
                <button
                  className="icon-btn refresh"
                  aria-label="Refresh menu"
                  onClick={reloadMenu}
                >
                  <RefreshCw size={18} />
                </button>
              </div>
              <div className="menu-filters">
                <div className="categories">
                  {['All', 'Meals', 'Snacks', 'Drinks'].map((c) => (
                    <button
                      className={category === c ? 'selected' : ''}
                      key={c}
                      onClick={() => setCategory(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <label className="search">
                  <Search size={18} />
                  <input
                    aria-label="Search menu"
                    placeholder="Search food..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
              </div>
              {visible.length === 0 ? (
                <Empty
                  icon={Search}
                  title="No items found"
                  body="Try another category or search."
                />
              ) : (
                <div className="food-grid">
                  {visible.map((m) => (
                    <FoodCard key={m.id} m={m} cart={cart} change={change} />
                  ))}
                </div>
              )}
            </div>
            <aside className="cart-panel">{cartContent}</aside>
          </section>
        </>
      )}
      {count > 0 && view === 'menu' && (
        <button className="mobile-cart" onClick={() => setShowCart(true)}>
          <ShoppingBag size={20} />
          {count} items · {money(total)}
          <span>
            View order <ChevronRight size={18} />
          </span>
        </button>
      )}
      {showCart && (
        <Modal title="Your order" onClose={() => setShowCart(false)}>
          {cartContent}
        </Modal>
      )}
    </main>
  )
}
