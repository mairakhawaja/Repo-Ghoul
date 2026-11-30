import { useEffect, useState } from 'react';

type ApiStatus = 'checking' | 'ok' | 'unavailable';

export function App() {
  const [api, setApi] = useState<ApiStatus>('checking');

  useEffect(() => {
    fetch('/api/hello')
      .then((r) => (r.ok ? setApi('ok') : setApi('unavailable')))
      .catch(() => setApi('unavailable'));
  }, []);

  return (
    <main className="page">
      <h1>Hello, Mulch</h1>
      <p>Repo Ghoul is waking up. The pet is coming soon.</p>
      <p role="status">
        API: {api === 'checking' ? 'checking...' : api === 'ok' ? 'online' : 'unavailable'}
      </p>
    </main>
  );
}
