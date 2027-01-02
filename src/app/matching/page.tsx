'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, XCircle, RotateCcw, Heart } from 'lucide-react';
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
type Session = { kind?: string; matches?: Record<string, string>; heartsRemaining?: number; level: number; totalXp: number; sessionId: string; session: { totalPairs: number }; leftItems: Item[]; rightItems: Item[] };
type Match = { matched: boolean; xpEarned?: number; totalXp?: number; explanation?: string; reference?: string; heartsRemaining?: number; failed?: boolean; result?: Result };
type Result = ConfirmedQuestRewards & { nextLevel?: number; passed?: boolean; totalXp?: number; score: number; pairsMatched: number; totalPairs: number; xpEarned: number; achievementXp?: number };

async function request(url: string, method: string, body: unknown) {
  const response = await fetchWithTimeout(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok || !result.success) throw new GameRequestError(result.error?.message || 'Could not save your game. Please try again.', result.error?.code);
  return result.data;
}

function Matching() {
  const params = useSearchParams();
  const router = useRouter();
  const attemptId = params.get('attempt');
  const pairCount = 6;
  const topic = params.get('topic') || '';
  const levelParam = params.get('level');
  const level = levelParam === null ? undefined : parseQuestLevel(levelParam);
  const invalidLevel = levelParam !== null && level === undefined;
  const audio = useGameAudio();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const finishButton = useRef<HTMLButtonElement>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState('');
  const [roundFinished, setRoundFinished] = useState(false);
  const [loadErrorCode, setLoadErrorCode] = useState<string | undefined>();
  const [miss, setMiss] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [feedback, setFeedback] = useState<{ explanation: string; reference?: string; xp?: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const [xp, setXp] = useState<number | null>(null);
  const [reward, setReward] = useState<{ id: string; amount: number } | null>(null);
  const [hearts, setHearts] = useState(5);
  const pendingSubmission = useRef<{ left: string; right: string; id: string } | null>(null);
  const lock = useRef(false);
  const startRequest = useRef<{ key: string; promise: Promise<Session> } | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const requestKey = JSON.stringify([pairCount, topic, level, attemptId, round]);

  useEffect(() => { if (reviewOpen) reviewHeading.current?.focus({ preventScroll: true }); }, [reviewOpen]);

  useEffect(() => {
    if (invalidLevel) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true); setError(''); setRoundFinished(false); setLoadErrorCode(undefined); setStatus(''); setSession(null); setResult(null); setReviewOpen(false);
      setLeft(null); setRight(null); setMatches({}); setFeedback(null);
    });
    // A round start is a mutation, so share it across development effect replays.
    const key = requestKey;
    if (startRequest.current?.key !== key) {
      startRequest.current = { key, promise: attemptId ? request('/api/attempts', 'POST', { sessionId: attemptId }) : request('/api/matching/preload', 'POST', { pairCount, level, ...(topic && { topic }) }) };
    }
    startRequest.current.promise
      .then((data: Session) => { if (data.kind && data.kind !== 'matching') throw new Error('This saved game is not a matching game.'); if (active) { setSession(data); setMatches(data.matches ?? {}); setXp(data.totalXp ?? null); setReward(null); setHearts(data.heartsRemaining ?? 5); pendingSubmission.current = null; } })
      .catch((err: Error) => { if (active) { setError(err.message || 'Unable to start matching.'); setLoadErrorCode(err instanceof GameRequestError ? err.code : undefined); } })
      .finally(() => { if (active) { setSettledKey(key); setLoading(false); } });
    return () => { active = false; };
  }, [pairCount, topic, level, attemptId, round, invalidLevel, requestKey]);

  async function attempt(leftId: string, rightId: string) {
    if (!session || lock.current) return;
    const pending = pendingSubmission.current;
    const submission = pending?.left === leftId && pending.right === rightId ? pending : { left: leftId, right: rightId, id: crypto.randomUUID() };
    pendingSubmission.current = submission;
    lock.current = true; setBusy(true); setError(''); setMiss([]); setFeedback(null); setStatus('Checking pair…');
    try {
      const data: Match = await request('/api/matching', 'PATCH', {
        sessionId: session.sessionId, leftId, rightId, submissionId: submission.id, timeSpentMs: 0,
      });
      pendingSubmission.current = null;
      if (typeof data.heartsRemaining === 'number') setHearts(previous => Math.min(previous, data.heartsRemaining!));
      if (typeof data.totalXp === 'number') setXp(data.totalXp);
      if (data.failed && data.result) setResult(data.result);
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
        requestAnimationFrame(() => finishButton.current?.focus({ preventScroll: false }));
      }
    } catch (err) {
      if (err instanceof GameRequestError && err.code === 'ROUND_FINISHED') setRoundFinished(true);
      setError(err instanceof Error ? err.message : 'Could not check this pair.'); setStatus('');
    }
    finally { lock.current = false; setBusy(false); }
  }

  function chooseLeft(id: string) {
    if (lock.current || pendingSubmission.current || matches[id]) return;
    setMiss([]); setStatus(''); setFeedback(null); audio.playClick();
    if (left === id) { setLeft(null); return; }
    setLeft(id); if (right) void attempt(id, right);
  }
  function chooseRight(id: string) {
    if (lock.current || pendingSubmission.current || Object.values(matches).includes(id)) return;
    setMiss([]); setStatus(''); setFeedback(null); audio.playClick();
    if (right === id) { setRight(null); return; }
    setRight(id); if (left) void attempt(left, id);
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
      setHearts(saved.heartsRemaining ?? 5);
      pendingSubmission.current = null;
      setXp(saved.totalXp ?? null);
      setLeft(null); setRight(null); setMiss([]); setFeedback(null); setReward(null);
      setStatus('Saved progress restored.');
    } catch (err) {
      if (err instanceof GameRequestError && err.code === 'ROUND_FINISHED') setRoundFinished(true);
      setError(err instanceof Error ? err.message : 'Could not reload saved progress.');
    } finally { lock.current = false; setBusy(false); }
  }
  function restartRound() {
    if (attemptId || level === undefined) router.replace(`/matching?level=${session?.level ?? level}`);
    else setRound(n => n + 1);
  }
  if (invalidLevel) return <PlayFrame kind="matching" hideBack><GameUnavailable kind="matching" finished={false}
    message="This level is invalid." restartHref="/matching" onRetry={() => router.replace('/matching')} /></PlayFrame>;
  if (loading || settledKey !== requestKey) return <PlayLoading kind="matching" />;
  if (!session) return (
    <PlayFrame kind="matching" hideBack>
      <GameUnavailable kind="matching" finished={loadErrorCode === 'ROUND_FINISHED'} message={error || 'No pairs are available yet.'}
        restartHref={level === undefined ? '/matching' : `/matching?level=${level}`} onRetry={() => setRound(n => n + 1)} />
    </PlayFrame>
  );
  if (roundFinished) return <PlayFrame kind="matching" hideBack>
    <GameUnavailable kind="matching" finished message={error} restartHref={`/matching?level=${session.level}`} onRetry={restartRound} />
  </PlayFrame>;
  if (result) return (
    <PlayFrame results kind="matching" level={session.level} xp={xp} current={result.pairsMatched} total={result.totalPairs}>
      <CompactResults title={result.passed === undefined ? 'Pairs complete!' : result.passed ? (!result.nextLevel ? 'All Levels Complete' : `Level ${session.level} Complete`) : 'Try again'}
        correct={result.pairsMatched} total={result.totalPairs} accuracy={result.score}
        xp={result.xpEarned + (result.achievementXp || 0)} level={session.level}
        passed={result.passed} next={result.nextLevel} pair gameName="Match Pairs"
        failureDescription="You used all five hearts. Review your matched pairs or try the level again."
        onReview={() => setReviewOpen(open => !open)} reviewOpen={reviewOpen}
        homePrimary={!!result.passed && !result.nextLevel}
        onReplay={restartRound}
        primary={result.nextLevel ? <Link className={resultStyles.primary} href={`/matching?level=${result.nextLevel}`}>Continue to Level {result.nextLevel} <ArrowRight size={18} /></Link>
          : result.passed ? <Link className={resultStyles.primary} href="/dashboard">Home</Link>
          : <button className={resultStyles.primary} onClick={restartRound}><RotateCcw size={18} /> Retry Level {session.level}</button>}>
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
        <div className={styles.hearts} role="img" aria-label={`${hearts} of 5 hearts remaining`}>
          <span className={styles.heartIcons} aria-hidden="true">{Array.from({ length: 5 }, (_, index) =>
            <Heart key={index} size={22} className={index < hearts ? styles.heartFull : styles.heartEmpty} />)}</span>
        </div>
        <div role="status" aria-live="polite" aria-atomic="true" data-game-announcement>
          {feedback
            ? <GameFeedback correct matched xp={feedback.xp} explanation={feedback.explanation} reference={feedback.reference} />
            : <div className={styles.matchStatus} data-missed={miss.length > 0 || undefined}>
              {miss.length > 0 && <XCircle size={19} aria-hidden="true" />}
              <span>{status || (left || right ? 'Selected · ' + (session.leftItems.find(item => item.id === left)?.text ?? session.rightItems.find(item => item.id === right)?.text) : 'Select one item from each column.')}</span>
            </div>}
        </div>
        <div className={`${styles.matchGrid} mt-4`}>
          {[{ items: session.leftItems, side: 'left' }, { items: session.rightItems, side: 'right' }].map(({ items, side }) =>
            <div key={side} className={styles.matchColumn} style={{ gridRow: `span ${items.length + 1}` }} role="group" aria-label={side === 'left' ? 'First list' : 'Second list'}>
              <p className={styles.columnLabel}>{side === 'left' ? 'First list' : 'Second list'}</p>
              {items.map(item => {
                const matched = side === 'left' ? !!matches[item.id] : Object.values(matches).includes(item.id);
                const selected = side === 'left' ? left === item.id : right === item.id;
                return <button key={item.id}
                  data-xp-source={!feedback && side === 'left' && reward?.id === item.id && matched ? true : undefined}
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
        {count === session.session.totalPairs && <div className={styles.gameFooter}><button ref={finishButton} className={styles.action} disabled={busy} onClick={finish}>{busy ? 'Saving…' : 'Finish game'}</button></div>}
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
