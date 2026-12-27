import { api } from '../api.js';
import { useLoad, submit, run } from '../hooks.js';

export default function Orders() {
  const { data, error, load } = useLoad(api.orders, 10000);
  return (
    <>
      <h2>My orders</h2>
      {error && <p role="alert">{error}</p>}
      {!data.length && <p>No orders yet. Pick something from the menu.</p>}
      {data.map((o) => (
        <div key={o._id} className="panel">
          <div className="row">
            <span>{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}, ₹{o.total}</span>
            <span className="tag">{o.status}</span>
            {o.status === 'placed' && <button className="ghost" onClick={() => run(() => api.cancelOrder(o._id), load)}>Cancel</button>}
          </div>
          {o.status === 'collected' && (
            <form className="row" onSubmit={submit((form) => {
              form.set('orderId', o._id);
              if (!form.get('media').size) form.delete('media');
              return api.addReview(form);
            }, () => alert('Review posted'))}>
              <select name="rating" aria-label="Rating">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
              <input name="comment" placeholder="How was it?" maxLength="500" />
              <input name="media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" />
              <button>Post review</button>
            </form>
          )}
        </div>
      ))}
    </>
  );
}
