import { api } from '../api.js';
import { useLoad, submit, run } from '../hooks.js';

const next = { placed: 'accepted', accepted: 'preparing', preparing: 'ready', ready: 'collected' };
const nextPrint = { pending: 'printed', printed: 'collected' };

export default function Canteen() {
  const orders = useLoad(api.orders, 8000);
  const prints = useLoad(api.prints, 8000);
  const menu = useLoad(api.menu);
  return (
    <>
      <h2>Orders</h2>
      {orders.data.filter((o) => next[o.status]).map((o) => (
        <div key={o._id} className="panel row">
          <span><b>{o.student?.name}</b>: {o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}, ₹{o.total}</span>
          <span className="tag">{o.status}</span>
          <button onClick={() => run(() => api.orderStatus(o._id, next[o.status]), orders.load)}>Mark {next[o.status]}</button>
        </div>
      ))}
      <h2>Printouts</h2>
      {prints.data.filter((j) => nextPrint[j.status]).map((j) => (
        <div key={j._id} className="panel row">
          <span><b>{j.student?.name}</b>: {j.fileName}, {j.copies} × {j.color ? 'colour' : 'B/W'}, ₹{j.total}</span>
          <button className="ghost" onClick={() => run(async () => window.location.assign((await api.printFile(j._id)).url))}>Download</button>
          <button onClick={() => run(() => api.printStatus(j._id, nextPrint[j.status]), prints.load)}>Mark {nextPrint[j.status]}</button>
        </div>
      ))}
      <h2>Menu</h2>
      <form className="panel row" onSubmit={submit((f) => api.addItem({ name: f.get('name'), price: Number(f.get('price')) }), menu.load)}>
        <input name="name" placeholder="Item name" required /><input name="price" type="number" min="1" placeholder="Price ₹" required />
        <button>Add item</button>
      </form>
      {menu.data.map((m) => (
        <div key={m._id} className="panel row">
          <span>{m.name}, ₹{m.price}</span>
          <button className="ghost" onClick={() => run(() => api.updateItem(m._id, { available: !m.available }), menu.load)}>
            {m.available ? 'Mark sold out' : 'Mark available'}
          </button>
        </div>
      ))}
    </>
  );
}
