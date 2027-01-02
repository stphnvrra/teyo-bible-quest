'use client';

import Link from 'next/link';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="en"><body style={{ margin: 0, background: '#fff7df', color: '#19294d', fontFamily: 'system-ui, sans-serif' }}>
    <main style={{ minHeight: '100vh', display: 'grid', placeContent: 'center', gap: '1rem', padding: '1.5rem' }}>
      <h1>Something went wrong</h1>
      <p>We couldn’t open Bible Quest. Please try again.</p>
      <button onClick={reset} style={{ minHeight: 44, background: '#facc35', color: '#19294d', border: '1px solid #986807', borderRadius: 12 }}>Try again</button>
      <Link href="/" style={{ color: '#19294d' }}>Go home</Link>
    </main>
  </body></html>;
}
