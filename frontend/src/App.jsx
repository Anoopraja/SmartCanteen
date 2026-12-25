import { useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import Brand from './components/common/Brand.jsx'
import Navbar from './components/common/Navbar.jsx'
import StudentPage from './pages/StudentPage.jsx'

const demoMenu = [
  { id: '1', name: 'Veg Samosa', category: 'Snacks', description: 'Crispy pastry with a spicy potato filling.', price: 15, emoji: '🥟', color: '#f5d79d', minutes: 8, available: true },
  { id: '2', name: 'Masala Chai', category: 'Drinks', description: 'Ginger, cardamom and a splash of milk.', price: 12, emoji: '☕', color: '#e5b99b', minutes: 5, available: true },
  { id: '3', name: 'Paneer Roll', category: 'Snacks', description: 'Soft wrap with paneer, onions and tangy chutney.', price: 65, emoji: '🌯', color: '#e9dca8', minutes: 12, available: true },
  { id: '4', name: 'Veg Maggi', category: 'Meals', description: 'Hot noodles tossed with vegetables and masala.', price: 45, emoji: '🍜', color: '#f1d5a5', minutes: 10, available: true },
  { id: '5', name: 'Aloo Paratha', category: 'Meals', description: 'Two stuffed parathas with curd and pickle.', price: 55, emoji: '🫓', color: '#efcda2', minutes: 15, available: true },
  { id: '6', name: 'Cold Coffee', category: 'Drinks', description: 'Creamy chilled coffee, made fresh.', price: 50, emoji: '🥤', color: '#d7c6b5', minutes: 7, available: true },
  { id: '7', name: 'Veg Thali', category: 'Meals', description: 'Rice, dal, sabzi, roti and salad.', price: 85, emoji: '🍛', color: '#d9e7bc', minutes: 20, available: true },
]

export default function App() {
  const [view, setView] = useState('menu')
  const [toast, setToast] = useState('')
  const user = { id: 'demo-student', name: 'Demo Student', role: 'student' }

  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(timeout)
  }, [toast])

  return (
    <>
      <Navbar user={user} view={view} setView={setView} />
      <div className="demo-banner" role="note">
        Demo mode · Sample menu and local orders
      </div>
      <StudentPage
        user={user}
        menu={demoMenu}
        reloadMenu={() => setToast('Menu is up to date.')}
        notify={setToast}
        view={view}
        setView={setView}
      />
      <footer>
        <Brand />
        <span>Built for campus life. Pick up, don’t queue.</span>
        <span>SmartCanteen · Demo</span>
      </footer>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={22} />
          {toast}
          <button className="icon-btn" aria-label="Dismiss" onClick={() => setToast('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </>
  )
}
