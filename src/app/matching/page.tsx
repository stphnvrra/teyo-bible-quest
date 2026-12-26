'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Link2, RotateCcw, Sparkles } from 'lucide-react';
import { BrandWordmark } from '@/components/layout/brand-wordmark';
import { FaithLoader } from '@/components/ui/FaithLoader';
import { useGameAudio } from '@/hooks/use-game-audio';

type Item = { id: string; text: string };
type Session = { sessionId: string; session: { totalPairs: number }; leftItems: Item[]; rightItems: Item[] };
type Match = { matched: boolean; xpEarned?: number };
type Result = { score: number; pairsMatched: number; totalPairs: number; xpEarned: number };

async function request(url: string, method: string, body: unknown) {
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.error?.message || 'Could not save your game. Please try again.');
  return result.data;
}

function Matching() {
  const params = useSearchParams();
  const rawCount = Number(params.get('count') || 6);
  const pairCount = Number.isInteger(rawCount) && rawCount >= 3 && rawCount <= 10 ? rawCount : 6;
  const topic = params.get('topic') || '';
  const audio = useGameAudio();
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const lock = useRef(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true); setError(''); setStatus(''); setSession(null); setResult(null);
      setLeft(null); setRight(null); setMatches({});
    });
    request('/api/matching/preload', 'POST', { pairCount, ...(topic && { topic }) })
      .then((data: Session) => { if (active) setSession(data); })
      .catch((err: Error) => { if (active) setError(err.message || 'Unable to start matching.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pairCount, topic, round]);

  async function attempt(leftId: string, rightId: string) {
    if (!session || lock.current) return;
    lock.current = true; setBusy(true); setError(''); setStatus('Checking pair…');
    try {
      const data: Match = await request('/api/matching', 'PATCH', {
        sessionId: session.sessionId, leftId, rightId, timeSpentMs: 0,
      });
      if (data.matched) {
        setMatches(prev => ({ ...prev, [leftId]: rightId }));
        setStatus(data.xpEarned ? `Matched! +${data.xpEarned} XP` : 'Matched!');
        audio.playMatch(); if (data.xpEarned) audio.playXP();
        queryClient.invalidateQueries({ queryKey: ['user'] });
      } else { setStatus('Not quite. Try another pair.'); audio.playMismatch(); }
      setLeft(null); setRight(null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not check this pair.'); setStatus(''); }
    finally { lock.current = false; setBusy(false); }
  }

  function chooseLeft(id: string) {
    if (lock.current || matches[id]) return;
    audio.playClick();
    if (left === id) { setLeft(null); return; }
    setLeft(id); if (right) void attempt(id, right);
  }
  function chooseRight(id: string) {
    if (lock.current || Object.values(matches).includes(id)) return;
    audio.playClick();
    if (right === id) { setRight(null); return; }
    setRight(id); if (left) void attempt(left, id);
  }
  async function finish() {
    if (!session || lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const data: Result = await request('/api/matching', 'PATCH', { sessionId: session.sessionId, complete: true });
      setResult(data); audio.playCompletion();
      queryClient.invalidateQueries({ queryKey: ['user'] });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not finish this game.'); }
    finally { lock.current = false; setBusy(false); }
  }
  if (loading) return <FaithLoader fullScreen size="lg" />;
  if (!session) return <main className="game-screen game-centered"><section className="quest-panel p-6 text-center">
    <Link2 className="mx-auto mb-3" aria-hidden="true" /><h1 className="text-xl font-bold">Matching unavailable</h1>
    <p role="alert" className="my-3">{error || 'No pairs are available yet.'}</p>
    <button className="quest-action" onClick={() => setRound(n => n + 1)}>Try again</button>
    <Link className="quest-secondary mt-3" href="/dashboard">Back to home</Link>
  </section></main>;
  if (result) return <main className="game-screen game-centered"><section className="quest-panel quest-celebrate p-6 text-center" aria-live="polite">
    <div className="quest-medal"><img src="/assets/illustrations/scripture-reward.webp" alt="" width="112" height="112" /></div>
    <p className="quest-kicker">Round complete</p><h1 className="text-3xl font-black">Pairs complete!</h1>
    <p className="my-3">{result.pairsMatched} of {result.totalPairs} matched · {result.score}%</p>
    <p className="quest-reward"><Sparkles size={20} /> +{result.xpEarned} XP</p>
    <button className="quest-action mt-5" onClick={() => setRound(n => n + 1)}><RotateCcw size={18} /> Play again</button>
    <Link className="quest-secondary mt-3" href="/dashboard">Return home</Link>
  </section></main>;
  const count = Object.keys(matches).length;
  return <main className="game-screen">
    <header className="quest-header"><div className="quest-header-inner">
      <Link href="/dashboard" className="quest-back"><ArrowLeft size={18} /> Back</Link>
      <BrandWordmark size="compact" /><span className="quest-counter">{count} / {session.session.totalPairs}</span>
    </div><div className="quest-progress" role="progressbar" aria-label="Pairs matched" aria-valuenow={count} aria-valuemax={session.session.totalPairs}>
      <span style={{ width: `${count / session.session.totalPairs * 100}%` }} />
    </div></header>
    <div className="quest-content"><section className="quest-panel">
      <p className="quest-kicker"><Link2 size={16} /> Match pairs</p>
      <h1 className="quest-question">Connect the related items</h1>
      <p className="mb-4 text-sm">Choose one item from each column. You can select either side first.</p>
      <div className="quest-match-grid">
        {[{ items: session.leftItems, side: 'left' }, { items: session.rightItems, side: 'right' }].map(({ items, side }) =>
          <div key={side} className="grid content-start gap-2" aria-label={side === 'left' ? 'First column' : 'Second column'}>
            {items.map(item => {
              const matched = side === 'left' ? !!matches[item.id] : Object.values(matches).includes(item.id);
              const selected = side === 'left' ? left === item.id : right === item.id;
              return <button key={item.id} className={`quest-option quest-match-option ${matched ? 'is-correct' : ''} ${selected ? 'is-selected' : ''}`}
                data-testid={side === 'left' ? 'match-left' : 'match-right'} aria-pressed={selected || matched} disabled={matched || busy}
                onClick={() => side === 'left' ? chooseLeft(item.id) : chooseRight(item.id)}>
                {item.text}{matched && <CheckCircle2 size={16} aria-label="Matched" />}
              </button>;
            })}
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className={`quest-feedback mt-4 ${status.startsWith('Matched!') ? 'quest-reward-pop' : ''}`}>{status || 'Select two related items to match them.'}</p>
      {error && <div role="alert" className="quest-error mt-3">{error}
        {left && right && <button className="quest-secondary mt-2" onClick={() => attempt(left, right)}>Retry pair</button>}
      </div>}
      {count === session.session.totalPairs && <button className="quest-action mt-4" disabled={busy} onClick={finish}>{busy ? 'Saving…' : 'Finish game'}</button>}
    </section></div>
  </main>;
}

export default function MatchingPage() {
  return <Suspense fallback={<FaithLoader fullScreen size="lg" />}><Matching /></Suspense>;
}
