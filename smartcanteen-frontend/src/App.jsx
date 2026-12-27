import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import { run } from './hooks.js';
import Home from './pages/Home.jsx';
import Auth from './pages/Auth.jsx';
import Print from './pages/Print.jsx';
import Orders from './pages/Orders.jsx';
import Canteen from './pages/Canteen.jsx';
import Admin from './pages/Admin.jsx';
import Profile from './pages/Profile.jsx';

export default function App() {
  const [user, setUser] = useState();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  useEffect(() => { api.me().then(setUser).catch(() => setUser(null)); }, []);
  if (user === undefined) return <p className="shell">Loading…</p>;

  const role = user?.role;
  const only = (allowed, page) => (role === allowed ? page : <Navigate to="/login" />);
  const logout = () => run(api.logout, () => { setUser(null); navigate('/'); });

  return (
    <div className="shell">
      <header className="top">
        <Link to="/" className="logo">✱ SmartCanteen</Link>
        <input type="search" placeholder="Search food" aria-label="Search food" value={query}
          onChange={(e) => { setQuery(e.target.value); navigate('/'); }} />
        {user ? <><span>Hello, <b>{user.name}</b></span><button className="ghost" onClick={logout}>Log out</button></>
          : <Link to="/login" className="btn">Log in</Link>}
      </header>
      <nav className="chips">
        <NavLink to="/">Menu</NavLink>
        {role === 'student' && <><NavLink to="/print">Printouts</NavLink><NavLink to="/orders">My orders</NavLink></>}
        {role === 'canteen' && <NavLink to="/canteen">Canteen desk</NavLink>}
        {role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        {user && <NavLink to="/profile">Profile</NavLink>}
      </nav>
      <Routes>
        <Route path="/" element={<Home user={user} query={query} />} />
        <Route path="/login" element={user ? <Navigate to="/" /> : <Auth onAuth={setUser} />} />
        <Route path="/print" element={only('student', <Print />)} />
        <Route path="/orders" element={only('student', <Orders />)} />
        <Route path="/canteen" element={only('canteen', <Canteen />)} />
        <Route path="/admin" element={only('admin', <Admin />)} />
        <Route path="/profile" element={user ? <Profile user={user} onUpdated={setUser} /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}
