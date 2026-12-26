'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { PlayFrame, PlayLoading } from '@/components/game/play-frame';
import styles from '@/components/game/play.module.css';
import { MatchingEmblem, XpCoin } from '@/components/icons/game-icons';
import { LevelUnlock } from '@/components/game/LevelUnlock';
import { useGameAudio } from '@/hooks/use-game-audio';

type Item = { id: string; text: string };
type Session = { kind?: string; matches?: Record<string, string>; level: number; totalXp: number; sessionId: string; session: { totalPairs: number }; leftItems: Item[]; rightItems: Item[] };
type Match = { matched: boolean; xpEarned?: number; totalXp?: number };
type Result = { nextLevel?: number; passed?: boolean; totalXp?: number; score: number; pairsMatched: number; totalPairs: number; xpEarned: number; completionBonus?: number; achievementXp?: number };

async function request(url: string, method: string, body: unknown) {
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.error?.message || 'Could not save your game. Please try again.');
  return result.data;
}

function Matching() {
  const params = useSearchParams();
  const router = useRouter();
  const attemptId = params.get('attempt');
  const rawCount = Number(params.get('count') || 6);
  const pairCount = Number.isInteger(rawCount) && rawCount >= 3 && rawCount <= 10 ? rawCount : 6;
  const topic = params.get('topic') || '';
  const level = Math.max(1, Math.min(5, Number(params.get('level')) || 1));
  const audio = useGameAudio();
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [miss, setMiss] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const [earned, setEarned] = useState(0);
  const [xp, setXp] = useState<number | null>(null);
  const [reward, setReward] = useState<{ id: string; amount: number } | null>(null);
  const lock = useRef(false);
  const startRequest = useRef<{ key: string; promise: Promise<Session> } | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result) resultHeading.current?.focus();
  }, [result]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setEarned(0); setLoading(true); setError(''); setStatus(''); setSession(null); setResult(null);
      setLeft(null); setRight(null); setMatches({});
    });
    // A round start is a mutation, so share it across development effect replays.
    const key = JSON.stringify([pairCount, topic, level, attemptId, round]);
    if (startRequest.current?.key !== key) {
      startRequest.current = { key, promise: attemptId ? request('/api/attempts', 'POST', { sessionId: attemptId }) : request('/api/matching/preload', 'POST', { pairCount, level, ...(topic && { topic }) }) };
    }
    startRequest.current.promise
      .then((data: Session) => { if (data.kind && data.kind !== 'matching') throw new Error('This saved game is not a matching game.'); if (active) { setSession(data); setMatches(data.matches ?? {}); setXp(data.totalXp ?? null); setReward(null); } })
      .catch((err: Error) => { if (active) setError(err.message || 'Unable to start matching.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pairCount, topic, level, attemptId, round]);

  async function attempt(leftId: string, rightId: string) {
    if (!session || lock.current) return;
    lock.current = true; setBusy(true); setError(''); setMiss([]); setStatus('Checking pair…');
    try {
      const data: Match = await request('/api/matching', 'PATCH', {
        sessionId: session.sessionId, leftId, rightId, timeSpentMs: 0,
      });
      if (typeof data.totalXp === 'number') setXp(data.totalXp);
      setReward(data.matched && data.xpEarned ? { id: leftId, amount: data.xpEarned } : null);
      if (data.matched) {
        setEarned(n => n + (data.xpEarned || 0));
        setMatches(prev => ({ ...prev, [leftId]: rightId }));
        setStatus(data.xpEarned ? `Matched! +${data.xpEarned} XP` : 'Matched!');
        audio.playMatch(); if (data.xpEarned) audio.playXP();
        queryClient.invalidateQueries({ queryKey: ['attempts'] });
        queryClient.invalidateQueries({ queryKey: ['user'] });
      } else { setMiss([leftId,rightId]); setStatus('Not quite. Try another pair.'); audio.playMismatch(); }
      setLeft(null); setRight(null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not check this pair.'); setStatus(''); }
    finally { lock.current = false; setBusy(false); }
  }

  function chooseLeft(id: string) {
    if (lock.current || matches[id]) return;
    setMiss([]); setStatus(''); audio.playClick();
    if (left === id) { setLeft(null); return; }
    setLeft(id); if (right) void attempt(id, right);
  }
  function chooseRight(id: string) {
    if (lock.current || Object.values(matches).includes(id)) return;
    setMiss([]); setStatus(''); audio.playClick();
    if (right === id) { setRight(null); return; }
    setRight(id); if (left) void attempt(left, id);
  }
  async function finish() {
    if (!session || lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const data: Result = await request('/api/matching', 'PATCH', { sessionId: session.sessionId, complete: true });
      setResult(data);
      const bonus = (data.completionBonus || 0) + (data.achievementXp || 0);
      if (typeof data.totalXp === 'number') setXp(data.totalXp);
      setReward(bonus ? { id: 'completion', amount: bonus } : null); audio.playCompletion();
      queryClient.invalidateQueries({ queryKey: ['attempts'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['history'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not finish this game.'); }
    finally { lock.current = false; setBusy(false); }
  }
  if (loading) return <PlayLoading kind="matching" />;
  if (!session) return (
    <PlayFrame kind="matching">
      <section className={`${styles.panel} ${styles.result}`}>
        <MatchingEmblem className={styles.medal} aria-hidden="true" size={48} />
        <h1 className={styles.question}>Matching unavailable</h1>
        <p role="alert" className={styles.error}>{error || 'No pairs are available yet.'}</p>
        <button className={styles.action} onClick={() => setRound(n => n + 1)}>Try again</button>
        <div><Link className={styles.secondary} href="/dashboard">Back to dashboard</Link></div>
      </section>
    </PlayFrame>
  );
  if (result) return (
    <PlayFrame kind="matching" level={session.level} xp={xp} reward={reward} current={result.totalPairs} total={result.totalPairs}>
      <section className={`${styles.panel} ${styles.result} ${styles.appear}`} aria-live="polite">
        <Image className={styles.medal} src="/assets/illustrations/scripture-reward.webp" alt="" width={112} height={112} />
        <p className={styles.eyebrow}>Round complete</p>
        <h1 ref={resultHeading} tabIndex={-1} className={styles.question}>Pairs complete!</h1>
        <p>{result.pairsMatched} of {result.totalPairs} matched · {result.score}%</p>
        <p data-xp-source className={styles.reward}><XpCoin size={18} aria-hidden="true" /> +{result.xpEarned + (result.achievementXp || 0)} XP</p>
        {result.nextLevel ? <LevelUnlock level={session.level} next={result.nextLevel} href={`/matching?level=${result.nextLevel}`} /> :
          <div className="mt-5"><Link className={styles.action} href="/dashboard">Return Home</Link></div>}
        {!result.nextLevel && <button className={styles.secondary} onClick={() => attemptId ? router.replace(`/matching?level=${session.level}`) : setRound(n => n + 1)}><RotateCcw size={18} aria-hidden="true" /> Play again</button>}
        {result.nextLevel && <Link className={styles.secondary} href="/dashboard">Return Home</Link>}
      </section>
    </PlayFrame>
  );

  const count = Object.keys(matches).length;
  return (
    <PlayFrame kind="matching" level={session.level} xp={xp} reward={reward} earned={earned} current={count} total={session.session.totalPairs} confirmExit saving={busy || !!error}>
      <section className={styles.panel}>
        <h1 className="sr-only">Connect the related items</h1>
        <p role="status" aria-live="polite" data-xp-source className={styles.matchStatus}>
          {miss.length > 0 && <XCircle className="inline" size={18} aria-hidden="true" />}
          {status || (left || right ? 'Selected · ' + (session.leftItems.find(item => item.id === left)?.text ?? session.rightItems.find(item => item.id === right)?.text) : 'Select one item from each column.')}
        </p>
        <div className={`${styles.matchGrid} mt-4`}>
          {[{ items: session.leftItems, side: 'left' }, { items: session.rightItems, side: 'right' }].map(({ items, side }) =>
            <div key={side} className={styles.matchColumn} role="group" aria-label={side === 'left' ? 'First list' : 'Second list'}>
              <p className={styles.columnLabel}>{side === 'left' ? 'First list' : 'Second list'}</p>
              {items.map(item => {
                const matched = side === 'left' ? !!matches[item.id] : Object.values(matches).includes(item.id);
                const selected = side === 'left' ? left === item.id : right === item.id;
                return <button key={item.id}
                  className={[styles.choice, styles.matchChoice, miss.includes(item.id) && styles.wrong, matched && styles.correct, selected && styles.selected].filter(Boolean).join(' ')}
                  data-testid={side === 'left' ? 'match-left' : 'match-right'} aria-pressed={selected || matched} disabled={matched || busy}
                  onClick={() => side === 'left' ? chooseLeft(item.id) : chooseRight(item.id)}>
                  <span className={styles.choiceText}>{item.text}</span>
                  {miss.includes(item.id) && <XCircle size={16} aria-label="Try again" />}
                  {matched && <><CheckCircle2 size={16} aria-hidden="true" /><span className="sr-only"> Matched</span></>}
                  {selected && !matched && <span className="sr-only"> Selected</span>}
                </button>;
              })}
            </div>
          )}
        </div>
        {error && <div role="alert" className={styles.error}>{error}
          <button className={styles.secondary} onClick={() => window.location.reload()}>Reload saved progress</button>
          {left && right && <div><button className={styles.secondary} onClick={() => attempt(left, right)}>Retry pair</button></div>}
        </div>}
        {count === session.session.totalPairs && <button className={`${styles.action} mt-4`} disabled={busy} onClick={finish}>{busy ? 'Saving…' : 'Finish game'}</button>}
      </section>
    </PlayFrame>
  );
}

export default function MatchingPage() {
  return <Suspense fallback={<PlayLoading kind="matching" />}><Matching /></Suspense>;
}
