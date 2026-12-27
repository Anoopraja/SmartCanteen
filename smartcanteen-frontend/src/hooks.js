import { useCallback, useEffect, useState } from 'react';

export function useLoad(fn, every) {
  const [data, setData] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(() => fn().then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message)), [fn]);
  useEffect(() => {
    load();
    if (!every) return;
    const timer = setInterval(load, every);
    return () => clearInterval(timer);
  }, [load, every]);
  return { data, error, load };
}

export const run = async (action, after) => {
  try { await action(); await after?.(); } catch (e) { alert(e.message); }
};

export const submit = (handler, after) => (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  run(() => handler(new FormData(form), form), async () => { form.reset(); await after?.(); });
};
