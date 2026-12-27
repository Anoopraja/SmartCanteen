import { api } from '../api.js';
import { useLoad, submit, run } from '../hooks.js';

export default function Admin() {
  const hostels = useLoad(api.hostels);
  const users = useLoad(api.users);
  return (
    <>
      <form className="panel row" onSubmit={submit((f) => api.addHostel(Object.fromEntries(f)), hostels.load)}>
        <input name="name" placeholder="Hostel name" required /><button>Add hostel</button>
      </form>
      <form className="panel row" onSubmit={submit((f) => api.addCanteen(Object.fromEntries(f)), users.load)}>
        <input name="name" placeholder="Canteen owner" required /><input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" minLength="8" required />
        <select name="hostel" required><option value="">Hostel</option>{hostels.data.map((h) => <option key={h._id} value={h._id}>{h.name}</option>)}</select>
        <button>Add canteen account</button>
      </form>
      {users.data.filter((u) => u.role !== 'admin').map((u) => (
        <div key={u._id} className="panel row">
          <span>{u.name} ({u.role}), {u.email}</span>
          <button className="ghost" onClick={() => run(() => api.block(u._id, !u.blocked), users.load)}>{u.blocked ? 'Unblock' : 'Block'}</button>
        </div>
      ))}
    </>
  );
}
