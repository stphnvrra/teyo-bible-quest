'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { PlayFrame, PlayLoading } from '@/components/game/play-frame';
import { parseQuestLevel } from '@/lib/game/level-parameter';
import styles from '@/components/game/play.module.css';
import { CompactResults } from '@/components/game/CompactResults';
import { MotionDisclosure } from '@/components/ui/MotionDisclosure';
import { GameFeedback } from '@/components/game/GameFeedback';
import { GameUnavailable } from '@/components/game/GameUnavailable';
import { GameRequestError } from '@/lib/game/request-error';
import resultStyles from '@/components/game/quiz-results.module.css';
import { useGameAudio } from '@/hooks/use-game-audio';
import { notifyPlayerTabs } from '@/lib/cache/tab-events';
import { clearPlayerSnapshot } from '@/lib/cache/player-snapshot';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/feedback/ToastProvider';
import { notifyQuestRewards, type ConfirmedQuestRewards } from '@/components/feedback/quest-rewards';

type Item = { id: string; text: string };
type Session = { kind?: string; matches?: Record<string, string>; level: number; totalXp: number; sessionId: string; session: { totalPairs: number }; leftItems: Item[]; rightItems: Item[] };
type Match = { matched: boolean; xpEarned?: number; totalXp?: number; explanation?: string; reference?: string };
type Result = ConfirmedQuestRewards & { nextLevel?: number; passed?: boolean; totalXp?: number; score: number; pairsMatched: number; totalPairs: number; xpEarned: number; achievementXp?: number };

async function request(url: string, method: string, body: unknown) {
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok || !result.success) throw new GameRequestError(result.error?.message || 'Could not save your game. Please try again.', result.error?.code);
  return result.data;
}

function Matching() {
  const params = useSearchParams();
  const router = useRouter();
  const attemptId = params.get('attempt');
  const rawCount = Number(params.get('count') || 6);
  const pairCount = Number.isInteger(rawCount) && rawCount >= 3 && rawCount <= 10 ? rawCount : 6;
  const topic = params.get('topic') || '';
  const level = parseQuestLevel(params.get('level'));
  const audio = useGameAudio();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [mobileSide, setMobileSide] = useState<'left' | 'right'>('left');
  const sideButtons = useRef<Partial<Record<'left' | 'right', HTMLButtonElement | null>>>({});
  const finishButton = useRef<HTMLButtonElement>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState('');
  const [loadErrorCode, setLoadErrorCode] = useState<string | undefined>();
  const [miss, setMiss] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [feedback, setFeedback] = useState<{ explanation: string; reference?: string; xp?: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const [xp, setXp] = useState<number | null>(null);
  const [reward, setReward] = useState<{ id: string; amount: number } | null>(null);
  const lock = useRef(false);
  const startRequest = useRef<{ key: string; promise: Promise<Session> } | null>(null);

  useEffect(() => { if (reviewOpen) reviewHeading.current?.focus({ preventScroll: true }); }, [reviewOpen]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true); setError(''); setLoadErrorCode(undefined); setStatus(''); setSession(null); setResult(null); setReviewOpen(false);
      setLeft(null); setRight(null); setMatches({}); setFeedback(null); setMobileSide('left');
    });
    // A round start is a mutation, so share it across development effect replays.
    const key = JSON.stringify([pairCount, topic, level, attemptId, round]);
    if (startRequest.current?.key !== key) {
      startRequest.current = { key, promise: attemptId ? request('/api/attempts', 'POST', { sessionId: attemptId }) : request('/api/matching/preload', 'POST', { pairCount, level, ...(topic && { topic }) }) };
    }
    startRequest.current.promise
      .then((data: Session) => { if (data.kind && data.kind !== 'matching') throw new Error('This saved game is not a matching game.'); if (active) { setSession(data); setMatches(data.matches ?? {}); setXp(data.totalXp ?? null); setReward(null); } })
      .catch((err: Error) => { if (active) { setError(err.message || 'Unable to start matching.'); setLoadErrorCode(err instanceof GameRequestError ? err.code : undefined); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pairCount, topic, level, attemptId, round]);

  async function attempt(leftId: string, rightId: string) {
    if (!session || lock.current) return;
    lock.current = true; setBusy(true); setError(''); setMiss([]); setFeedback(null); setStatus('Checking pair…');
    try {
      const data: Match = await request('/api/matching', 'PATCH', {
        sessionId: session.sessionId, leftId, rightId, timeSpentMs: 0,
      });
      if (typeof data.totalXp === 'number') setXp(data.totalXp);
      setReward(data.matched && data.xpEarned ? { id: leftId, amount: data.xpEarned } : null);
      if (data.matched) {
        if (data.explanation) setFeedback({ explanation: data.explanation, reference: data.reference, xp: data.xpEarned });
        setMatches(prev => ({ ...prev, [leftId]: rightId }));
        setStatus(data.xpEarned ? `Matched! +${data.xpEarned} XP` : 'Matched!');
        audio.playMatch(); if (data.xpEarned) audio.playXP();
        if (user) void clearPlayerSnapshot(user.id);
        queryClient.invalidateQueries({ queryKey: ['attempts'] });
        queryClient.invalidateQueries({ queryKey: ['user'] });
        notifyPlayerTabs('changed');
      } else { setMiss([leftId,rightId]); setStatus('Not quite. Try another pair.'); audio.playMismatch(); }
      setLeft(null); setRight(null);
      if (data.matched && Object.keys(matches).length + 1 === session.session.totalPairs) {
        setMobileSide('left');
        requestAnimationFrame(() => finishButton.current?.focus({ preventScroll: false }));
      } else {
        showSide('left', true);
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not check this pair.'); setStatus(''); }
    finally { lock.current = false; setBusy(false); }
  }

  function showSide(side: 'left' | 'right', moveFocus = false) {
    setMobileSide(side);
    if (!moveFocus || !window.matchMedia?.('(max-width: 640px)').matches) return;
    requestAnimationFrame(() => {
      const button = sideButtons.current[side];
      if (!button) return;
      button.focus({ preventScroll: true });
      const top = button.getBoundingClientRect().top;
      if (top < 110 || top > window.innerHeight - 60) {
        button.scrollIntoView({ block: 'center', behavior: document.documentElement.dataset.motion === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      }
    });
  }
  function chooseLeft(id: string) {
    if (lock.current || matches[id]) return;
    setMiss([]); setStatus(''); setFeedback(null); audio.playClick();
    if (left === id) { setLeft(null); return; }
    setLeft(id); if (right) void attempt(id, right); else showSide('right', true);
  }
  function chooseRight(id: string) {
    if (lock.current || Object.values(matches).includes(id)) return;
    setMiss([]); setStatus(''); setFeedback(null); audio.playClick();
    if (right === id) { setRight(null); return; }
    setRight(id); if (left) void attempt(left, id); else showSide('left', true);
  }
  async function finish() {
    if (!session || lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const data: Result = await request('/api/matching', 'PATCH', { sessionId: session.sessionId, complete: true });
      notifyQuestRewards(notify, session.sessionId, data);
      setResult(data);
      const bonus = (data.completionBonus || 0) + (data.achievementXp || 0);
      if (typeof data.totalXp === 'number') setXp(data.totalXp);
      setReward(bonus ? { id: 'completion', amount: bonus } : null); audio.playCompletion();
      if (user) void clearPlayerSnapshot(user.id);
      queryClient.invalidateQueries({ queryKey: ['attempts'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['history'] });
      queryClient.invalidateQueries({ queryKey: ['quest-progress'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      notifyPlayerTabs('changed');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not finish this game.'); }
    finally { lock.current = false; setBusy(false); }
  }
  async function reloadProgress() {
    if (!session || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const saved: Session = await request('/api/attempts', 'POST', { sessionId: session.sessionId });
      if (saved.kind !== 'matching') throw new Error('Could not restore this matching game.');
      setSession(saved);
      setMatches(saved.matches ?? {});
      setXp(saved.totalXp ?? null);
      setLeft(null); setRight(null); setMiss([]); setFeedback(null); setReward(null);
      setStatus('Saved progress restored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reload saved progress.');
    } finally { lock.current = false; setBusy(false); }
  }
  if (loading) return <PlayLoading kind="matching" />;
  if (!session) return (
    <PlayFrame kind="matching" hideBack>
      <GameUnavailable kind="matching" finished={loadErrorCode === 'ROUND_FINISHED'} message={error || 'No pairs are available yet.'}
        restartHref={`/matching?level=${level}`} onRetry={() => setRound(n => n + 1)} />
    </PlayFrame>
  );
  if (result) return (
    <PlayFrame results kind="matching" level={session.level} xp={xp} current={result.pairsMatched} total={result.totalPairs}>
      <CompactResults title={result.passed === undefined ? 'Pairs complete!' : result.passed ? (!result.nextLevel ? 'All Levels Complete' : `Level ${session.level} Complete`) : 'Practice Complete'}
        correct={result.pairsMatched} total={result.totalPairs} accuracy={result.score}
        xp={result.xpEarned + (result.achievementXp || 0)} level={session.level}
        passed={result.passed} next={result.nextLevel} pair gameName="Match Pairs"
        onReview={() => setReviewOpen(open => !open)} reviewOpen={reviewOpen}
        homePrimary={!!result.passed && !result.nextLevel}
        onReplay={() => attemptId ? router.replace(`/matching?level=${session.level}`) : setRound(n => n + 1)}
        primary={result.nextLevel ? <Link className={resultStyles.primary} href={`/matching?level=${result.nextLevel}`}>Continue to Level {result.nextLevel} <ArrowRight size={18} /></Link>
          : result.passed ? <Link className={resultStyles.primary} href="/dashboard">Home</Link>
          : <button className={resultStyles.primary} onClick={() => attemptId ? router.replace(`/matching?level=${session.level}`) : setRound(n => n + 1)}><RotateCcw size={18} /> Retry Level {session.level}</button>}>
        <MotionDisclosure open={reviewOpen} id="answer-review"><section className={resultStyles.review} aria-labelledby="matching-review-title">
          <h2 id="matching-review-title" ref={reviewHeading} tabIndex={-1}>Matched pairs</h2>
          <div className={resultStyles.items}>
            {session.leftItems.filter(item => matches[item.id]).map(item => <article key={item.id} className={resultStyles.item}>
              <div className={resultStyles.detailContent}>
                <strong>{item.text}</strong>
                <p>{session.rightItems.find(rightItem => rightItem.id === matches[item.id])?.text ?? 'Answer unavailable'}</p>
              </div>
            </article>)}
            {!Object.keys(matches).length && <p>No matched pairs are available to review.</p>}
          </div>
        </section></MotionDisclosure>
      </CompactResults>
    </PlayFrame>
  );

  const count = Object.keys(matches).length;
  return (
    <PlayFrame kind="matching" level={session.level} xp={xp} reward={reward} current={count} total={session.session.totalPairs} confirmExit saving={busy || !!error}>
      <section className={styles.panel}>
        <h1 className="sr-only">Connect the related items</h1>
        {!feedback && <p role="status" aria-live="polite" data-xp-source className={styles.matchStatus}>
          {miss.length > 0 && <XCircle className="inline" size={18} aria-hidden="true" />}
          {status || (left || right ? 'Selected · ' + (session.leftItems.find(item => item.id === left)?.text ?? session.rightItems.find(item => item.id === right)?.text) : 'Select one item from each column.')}
        </p>}
        {feedback && <GameFeedback correct matched xp={feedback.xp} explanation={feedback.explanation} reference={feedback.reference} />}
        {count === session.session.totalPairs && <div className={styles.gameFooter}><button ref={finishButton} className={styles.action} disabled={busy} onClick={finish}>{busy ? 'Saving…' : 'Finish game'}</button></div>}
        <div className={styles.matchSwitch} role="group" aria-label="Choose a list">
          {(['left', 'right'] as const).map(side => <button key={side} ref={element => { sideButtons.current[side] = element; }} type="button"
            aria-pressed={mobileSide === side} onClick={() => showSide(side)}>
            {side === 'left' ? 'First list' : 'Second list'}
          </button>)}
        </div>
        <div className={`${styles.matchGrid} mt-4`}>
          {[{ items: session.leftItems, side: 'left' }, { items: session.rightItems, side: 'right' }].map(({ items, side }) =>
            <div key={side} className={styles.matchColumn} data-mobile-active={mobileSide === side} role="group" aria-label={side === 'left' ? 'First list' : 'Second list'}>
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
          <button className={styles.secondary} disabled={busy} onClick={reloadProgress}>Reload saved progress</button>
          {left && right && <div><button className={styles.secondary} onClick={() => attempt(left, right)}>Retry pair</button></div>}
        </div>}
      </section>
    </PlayFrame>
  );
}

export default function MatchingPage() {
  return <Suspense fallback={<PlayLoading kind="matching" />}><Matching /></Suspense>;
}
