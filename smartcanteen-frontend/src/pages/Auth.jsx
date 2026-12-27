import { useState } from 'react';
import { api } from '../api.js';
import { submit } from '../hooks.js';

export default function Auth({ onAuth }) {
  const [signup, setSignup] = useState(false);
  const send = submit(async (form) => onAuth(await (signup ? api.register : api.login)(Object.fromEntries(form))));
  return (
    <form className="panel narrow" onSubmit={send}>
      <h2>{signup ? 'Create student account' : 'Log in'}</h2>
      {signup && <input name="name" placeholder="Name" minLength="2" required />}
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" minLength={signup ? 8 : 1} required />
      <button>{signup ? 'Create account' : 'Log in'}</button>
      <button type="button" className="ghost" onClick={() => setSignup(!signup)}>
        {signup ? 'I already have an account' : 'New student? Create account'}
      </button>
    </form>
  );
}
