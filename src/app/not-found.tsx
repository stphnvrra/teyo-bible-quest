import Link from 'next/link';

export default function NotFound() {
  return <main className="page-container">
    <section className="rounded-3xl border border-border bg-surface p-6 space-y-4">
      <h1 className="font-display text-2xl font-bold">Page not found</h1>
      <p>This page is unavailable. Return home to continue your quest.</p>
      <Link href="/" className="inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">Go home</Link>
    </section>
  </main>;
}
