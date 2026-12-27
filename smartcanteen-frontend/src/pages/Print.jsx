import { api } from '../api.js';
import { useLoad, submit, run } from '../hooks.js';

export default function Print() {
  const { data, error, load } = useLoad(api.prints, 10000);
  return (
    <>
      <form className="panel" onSubmit={submit((form) => api.createPrint(form), load)}>
        <h2>Upload document for printing</h2>
        <input name="file" type="file" accept="application/pdf" required />
        <input name="copies" type="number" min="1" max="50" defaultValue="1" aria-label="Copies" required />
        <select name="color" aria-label="Print type"><option value="false">Black and white</option><option value="true">Colour</option></select>
        <button>Upload document</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {data.map((j) => (
        <div key={j._id} className="panel row">
          <span><b>{j.fileName}</b><br />{j.pages} pages, {j.copies} copies, ₹{j.total}</span>
          <span className="tag">{j.status}</span>
          {j.status === 'pending' && <button className="ghost" onClick={() => run(() => api.cancelPrint(j._id), load)}>Cancel</button>}
        </div>
      ))}
    </>
  );
}
