import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { run } from '../hooks.js';

export default function Home({ user, query }) {
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({});
  const [picked, setPicked] = useState('');
  const navigate = useNavigate();
  const student = user?.role === 'student';
  useEffect(() => {
    if (student || user?.role === 'canteen') run(async () => setMenu(await api.menu()));
  }, [user]);

  const add = (id, step = 1) => id && setCart((c) => ({ ...c, [id]: Math.min(20, Math.max(0, (c[id] || 0) + step)) }));
  const lines = menu.filter((m) => cart[m._id]);
  const total = lines.reduce((s, m) => s + m.price * cart[m._id], 0);
  const order = () => run(() => api.placeOrder(lines.map((m) => ({ menuItem: m._id, qty: cart[m._id] }))),
    () => { setCart({}); navigate('/orders'); });

  return (
    <>
      <section className="hero">
        <div>
          <h1>Hot food, ready when you walk in</h1>
          <p>Order from your hostel canteen, skip the queue, and send your printouts along.</p>
          <a href="#menu" className="btn">Order food</a> <Link to="/print" className="btn outline">Upload document</Link>
        </div>
        <div className="art" aria-hidden="true">🍛</div>
        {student && (
          <div className="bar">
            <b>Quick add</b>
            <select value={picked} onChange={(e) => setPicked(e.target.value)} aria-label="Food item">
              <option value="">Choose an item</option>
              {menu.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
            </select>
            <button onClick={() => add(picked)} disabled={!picked}>Add to cart</button>
          </div>
        )}
      </section>

      <h2 id="menu">Today’s menu</h2>
      {!user && <p><Link to="/login">Log in</Link> to see your hostel’s menu.</p>}
      <div className="grid">
        {menu.filter((m) => m.name.toLowerCase().includes(query.toLowerCase())).map((m) => (
          <article key={m._id} className="dish">
            <div className="plate" aria-hidden="true">🍽️</div>
            <b>{m.name}</b><span>₹{m.price}</span>
            {student && <button onClick={() => add(m._id)}>Add</button>}
          </article>
        ))}
      </div>

      {lines.length > 0 && (
        <aside className="cart">
          {lines.map((m) => (
            <div key={m._id} className="row">
              <span>{m.name} × {cart[m._id]}</span>
              <button className="ghost" onClick={() => add(m._id, -1)} aria-label={`Remove one ${m.name}`}>−</button>
            </div>
          ))}
          <button onClick={order}>Place order, pay ₹{total} at pickup</button>
        </aside>
      )}
    </>
  );
}
