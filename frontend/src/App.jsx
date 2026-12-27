import { lazy, Suspense, useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { api } from './api/client.js'
import Brand from './components/common/Brand.jsx'
import Navbar from './components/common/Navbar.jsx'
const StudentPage = lazy(() => import('./pages/StudentPage.jsx'))
const VendorPage = lazy(() => import('./pages/VendorPage.jsx'))
const PrintPage = lazy(() => import('./pages/PrintPage.jsx'))
const AuthModal = lazy(() => import('./components/common/AuthModal.jsx'))
const ProfileModal = lazy(() => import('./components/common/ProfileModal.jsx'))

export default function App() {
  const [view, setView] = useState('menu')
  const [toast, setToast] = useState('')
  const [user, setUser] = useState(null)
  const [menu, setMenu] = useState([])
  const [appReady, setAppReady] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    let active = true
    Promise.allSettled([api('/auth/me'), api('/menu')]).then(
      ([session, menuResult]) => {
        if (!active) return
        if (session.status === 'fulfilled') setUser(session.value.user)
        else if (session.reason.status !== 401)
          setToast(session.reason.message)
        if (menuResult.status === 'fulfilled') setMenu(menuResult.value.menu)
        else setToast(menuResult.reason.message)
        setAppReady(true)
      },
    )
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(timeout)
  }, [toast])

  async function reloadMenu() {
    try {
      const result = await api('/menu')
      setMenu(result.menu)
    } catch (error) {
      setToast(error.message)
    }
  }

  function onAuth(nextUser) {
    setUser(nextUser)
    setAuthOpen(false)
    setView(nextUser.role === 'student' ? 'menu' : 'workspace')
  }

  async function signOut() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch (error) {
      setToast(error.message)
    }
    setUser(null)
    setProfileOpen(false)
    setView('menu')
    setToast('You have signed out.')
  }

  const studentView = !user || user.role === 'student'

  return (
    <>
      <Navbar
        user={user}
        view={view}
        setView={setView}
        onLogin={() => setAuthOpen(true)}
        onProfile={() => setProfileOpen(true)}
        onLogout={signOut}
      />
      {!appReady ? (
        <div className="loading" role="status">Loading SmartCanteen…</div>
      ) : (
        <Suspense fallback={<div className="loading" role="status">Loading…</div>}>
          {studentView && view !== 'workspace' ? (
            view === 'prints' ? (
              <PrintPage user={user} auth={() => setAuthOpen(true)} notify={setToast} />
            ) : (
              <StudentPage
                user={user}
                menu={menu}
                reloadMenu={reloadMenu}
                notify={setToast}
                auth={() => setAuthOpen(true)}
                view={view}
                setView={setView}
              />
            )
          ) : (
            <VendorPage
              menu={menu}
              reloadMenu={reloadMenu}
              notify={setToast}
              isAdmin={user?.role === 'admin'}
            />
          )}
        </Suspense>
      )}
      <footer>
        <Brand />
        <span>Built for campus life. Pick up, don’t queue.</span>
        <span>SmartCanteen</span>
      </footer>
      {authOpen && !user && (
        <Suspense fallback={null}>
          <AuthModal onClose={() => setAuthOpen(false)} onAuth={onAuth} />
        </Suspense>
      )}
      {profileOpen && user && (
        <Suspense fallback={null}>
          <ProfileModal
            user={user}
            onClose={() => setProfileOpen(false)}
            onSaved={setUser}
            notify={setToast}
          />
        </Suspense>
      )}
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
