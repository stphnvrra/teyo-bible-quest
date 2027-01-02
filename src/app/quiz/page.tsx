'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { GameFeedback } from '@/components/game/GameFeedback';
import { GameUnavailable } from '@/components/game/GameUnavailable';
import { GameRequestError } from '@/lib/game/request-error';
import { PlayFrame, PlayLoading } from '@/components/game/play-frame';
import { LoadingMessage } from '@/components/ui/CenteredLoading';
import { parseQuestLevel } from '@/lib/game/level-parameter';
import styles from '@/components/game/play.module.css';
import { useReadingTimer } from '@/components/game/AnswerReadingTimer';
import { modeName, type QuestMode } from '@/lib/game/levels';
import { QuizResults, displayQuestion } from '@/components/game/QuizResults';
import { useGameAudio } from '@/hooks/use-game-audio';
import { notifyPlayerTabs } from '@/lib/cache/tab-events';
import { clearFeedback, pendingFeedback, rememberFeedback, resumeQuizIndex } from '@/lib/game/resume-position';
import { clearPlayerSnapshot } from '@/lib/cache/player-snapshot';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/feedback/ToastProvider';
import { notifyQuestRewards, type ConfirmedQuestRewards } from '@/components/feedback/quest-rewards';

type Question = {
  id: string;
  type: 'multiple_choice' | 'true_false' | 'fill_blank';
  question: string;
  options?: { id: string; text: string }[];
  fillBlankOptions?: string[];
  tags?: string[];
};
type Feedback = {
  isCorrect: boolean;
  correctAnswerId: string | number;
  explanation: string;
  scriptureReference: string;
  translation?: string;
  xpEarned: number;
  totalXp: number;
};
type Session = { kind?: string; mode?: QuestMode; savedAnswers?: Record<string, { selected: string; feedback: Feedback }>; sessionId: string; questions: Question[]; totalQuestions: number; difficulty?: string; level: number; totalXp: number };
type Result = ConfirmedQuestRewards & { correctAnswers: number; totalQuestions: number; xpEarned: number; passed?: boolean; nextLevel?: number; totalXp?: number; achievementXp?: number };

function elapsedQuestionTime(start: number) {
  return Math.min(3600000, Math.max(0, Date.now() - start));
}

async function request(url: string, method: string, body: unknown) {
  const response = await fetchWithTimeout(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new GameRequestError(result.error?.message || 'Could not save your progress. Please try again.', result.error?.code);
  return result.data;
}

function Quiz() {
  const params = useSearchParams();
  const router = useRouter();
  const attemptId = params.get('attempt');
  const mode = params.get('mode') || 'quiz';
  const topic = params.get('topic') || '';
  const difficulty = params.get('difficulty') || '';
  const levelParam = params.get('level');
  const level = levelParam === null ? undefined : parseQuestLevel(levelParam);
  const invalidLevel = levelParam !== null && level === undefined;
  const rawCount = Number(params.get('count') || 10);
  const questionCount = mode === 'practice_mistakes' && Number.isInteger(rawCount) && rawCount >= 1 && rawCount <= 50 ? rawCount : 10;
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const audio = useGameAudio();
  const { notify } = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected: string; feedback: Feedback }>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [loadErrorCode, setLoadErrorCode] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [pendingChoice, setPendingChoice] = useState<string | null>(null);
  const [xp, setXp] = useState<number | null>(null);
  const [reward, setReward] = useState<{ id: string; amount: number } | null>(null);
  const busyRef = useRef(false);
  const questionStart = useRef(0);
  const startRequest = useRef<{ key: string; promise: Promise<Session> } | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const requestKey = JSON.stringify([mode, topic, difficulty, questionCount, level, attemptId, retry]);
  const questionHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (invalidLevel) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setError('');
      setLoadErrorCode(undefined);
      setSession(null);
      setIndex(0);
      setAnswers({});
      setResult(null);
      setPendingChoice(null);
    });
    // Reuse the in-flight start during React's effect replay. Starting a round writes server state.
    const key = requestKey;
    if (startRequest.current?.key !== key) {
      startRequest.current = { key, promise: attemptId ? request('/api/attempts', 'POST', { sessionId: attemptId }) : request('/api/quiz/preload', 'POST', {
        mode, ...(topic && { topic }), ...(difficulty && { difficulty }), questionCount, level,
      }) };
    }
    startRequest.current.promise.then((data: Session) => {
      if (!active) return;
      if (data.kind && data.kind !== 'quiz') throw new Error('This saved game is not a quiz.');
      if (!data.questions?.length) throw new Error('No questions are available for this game yet.');
      setSession(data);
      const saved = data.savedAnswers ?? {};
      setAnswers(saved);
      setIndex(resumeQuizIndex(data.questions, saved, pendingFeedback(data.sessionId)));
      setXp(data.totalXp ?? null);
      setReward(null);
      questionStart.current = Date.now();
    }).catch((err: Error) => {
      if (active) {
        setError(err.message || 'Unable to start the quiz.');
        setLoadErrorCode(err instanceof GameRequestError ? err.code : undefined);
      }
    }).finally(() => { if (active) { setSettledKey(key); setLoading(false); } });
    return () => { active = false; };
  }, [mode, topic, difficulty, questionCount, level, attemptId, retry, invalidLevel, requestKey]);

  useEffect(() => {
    if (!result && index > 0) questionHeading.current?.focus();
  }, [index, result]);

  const gameMode = session?.mode ?? mode;
  const question = session?.questions[index];
  const answer = question ? answers[question.id] : undefined;
  const reading = useReadingTimer(answer ? question!.id : null);
  const options = question?.type === 'fill_blank'
    ? question.fillBlankOptions?.map((text, i) => ({ id: String(i), text })) || []
    : question?.options || [];

  async function submit(choice: string) {
    if (!session || !question || answer || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setPendingChoice(choice);
    audio.playClick();
    try {
      const feedback: Feedback = await request('/api/quiz', 'PATCH', {
        sessionId: session.sessionId, questionId: question.id, selectedOptionId: choice,
        timeSpentMs: elapsedQuestionTime(questionStart.current),
      });
      rememberFeedback(session.sessionId, question.id);
      setAnswers(prev => ({ ...prev, [question.id]: { selected: choice, feedback } }));
      setPendingChoice(null);
      if (typeof feedback.totalXp === 'number') setXp(feedback.totalXp);
      setReward(feedback.isCorrect && feedback.xpEarned > 0 ? { id: question.id, amount: feedback.xpEarned } : null);
      if (feedback.isCorrect) { audio.playCorrect(); audio.playXP(); } else audio.playIncorrect();
      if (user) void clearPlayerSnapshot(user.id);
      queryClient.invalidateQueries({ queryKey: ['attempts'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      notifyPlayerTabs('changed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this answer.');
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function next() {
    if (!session || !answer || busyRef.current || !reading.canAdvance()) return;
    if (index < session.questions.length - 1) {
      clearFeedback(session.sessionId);
      setReward(null);
      setIndex(i => i + 1);
      setError('');
      questionStart.current = Date.now();
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const completed: Result = await request('/api/quiz', 'PATCH', { sessionId: session.sessionId, complete: true });
      clearFeedback(session.sessionId);
      notifyQuestRewards(notify, session.sessionId, completed);
      setResult(completed);
      if (typeof completed.totalXp === 'number') setXp(completed.totalXp);
      const bonus = (completed.completionBonus || 0) + (completed.achievementXp || 0);
      setReward(bonus ? { id: 'completion', amount: bonus } : null);
      audio.playCompletion();
      if (user) void clearPlayerSnapshot(user.id);
      queryClient.invalidateQueries({ queryKey: ['attempts'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['history'] });
      queryClient.invalidateQueries({ queryKey: ['quest-progress'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      notifyPlayerTabs('changed');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not finish the quiz.'); }
    finally { busyRef.current = false; setBusy(false); }
  }

  async function reloadProgress() {
    if (!session || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const saved: Session = await request('/api/attempts', 'POST', { sessionId: session.sessionId });
      if (saved.kind !== 'quiz' || !saved.questions?.length) throw new Error('Could not restore this quiz.');
      const savedAnswers = saved.savedAnswers ?? {};
      setSession(saved);
      setAnswers(savedAnswers);
      setIndex(resumeQuizIndex(saved.questions, savedAnswers, pendingFeedback(saved.sessionId)));
      setXp(saved.totalXp ?? null);
      setPendingChoice(null);
      setReward(null);
      questionStart.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reload saved progress.');
    } finally { busyRef.current = false; setBusy(false); }
  }

  if (invalidLevel) return <PlayFrame kind="quiz" hideBack><GameUnavailable kind="quiz" finished={false}
    message="This level is invalid." restartHref="/quiz" onRetry={() => router.replace(`/quiz?mode=${encodeURIComponent(mode)}`)} /></PlayFrame>;
  if (loading || settledKey !== requestKey) return <PlayLoading kind="quiz" />;
  if (!session || !question) return (
    <PlayFrame kind="quiz" hideBack>
      <GameUnavailable kind="quiz" finished={loadErrorCode === 'ROUND_FINISHED'} message={error || 'No questions are available yet.'}
        restartHref={mode === 'daily_challenge' ? '/daily' : `/quiz?mode=${encodeURIComponent(mode)}${level === undefined ? '' : `&level=${level}`}`} onRetry={() => setRetry(n => n + 1)} />
    </PlayFrame>
  );

  if (result) return (
    <PlayFrame results kind="quiz" title={modeName[gameMode as QuestMode] || 'Bible Trivia'} level={session.level} xp={xp} current={session.questions.length} total={session.questions.length}>
      <QuizResults result={result} level={session.level} mode={gameMode} title={modeName[gameMode as QuestMode] || 'Bible Trivia'}
        questions={session.questions.map(q => {
          const answer = answers[q.id];
          const choices = q.type === 'fill_blank' ? q.fillBlankOptions?.map((text, i) => ({ id: String(i), text })) : q.options;
          return { id: q.id, question: q.question, correct: answer?.feedback.isCorrect,
            selected: choices?.find(o => o.id === answer?.selected)?.text,
            correctAnswer: choices?.find(o => o.id === String(answer?.feedback.correctAnswerId))?.text,
            explanation: answer?.feedback.explanation, reference: answer?.feedback.scriptureReference,
            translation: answer?.feedback.translation };
        })} onReplay={() => {
          if (attemptId || level === undefined) router.replace(`/quiz?mode=${encodeURIComponent(gameMode)}&level=${session.level}`);
          else setRetry(n => n + 1);
        }} />
    </PlayFrame>
  );

  return (
    <PlayFrame kind="quiz" title={modeName[gameMode as QuestMode] || 'Bible Trivia'} level={session.level} xp={xp} reward={reward} current={index + 1} total={session.questions.length} confirmExit saving={busy || pendingChoice !== null}>
      <section className={styles.panel}>

        <h1 ref={questionHeading} tabIndex={-1} className={styles.question}>{displayQuestion(question.question)}</h1>
        <div className={`${styles.choices} ${styles.quizChoices} ${options.some(o => o.text.length > 45) ? styles.single : ''}`} role="group" aria-label="Answer choices">
          {options.map((option, i) => {
            const correct = !!answer && String(answer.feedback.correctAnswerId) === option.id;
            const wrong = !!answer && answer.selected === option.id && !correct;
            return (
              <button key={option.id} type="button"
                className={[styles.choice, pendingChoice === option.id && styles.selected, correct && styles.correct, wrong && styles.wrong].filter(Boolean).join(' ')}
                data-testid="quiz-answer" disabled={!!answer || busy || pendingChoice !== null} onClick={() => submit(option.id)}>
                <span className={styles.letter}>{String.fromCharCode(65 + i)}</span>
                <span className={styles.choiceText}>{option.text}</span>
                {correct && <CheckCircle2 size={21} aria-label="Correct answer" />}
                {wrong && <XCircle size={21} aria-label="Incorrect answer" />}
              </button>
            );
          })}
        </div>
        {busy && !answer && <LoadingMessage message="Checking your answer…" />}
        {error && <div className={styles.error} role="alert">
          <p>{error}</p>
          {pendingChoice !== null && <button className={styles.secondary} disabled={busy} onClick={reloadProgress}>Reload saved progress</button>}
          {pendingChoice !== null && <button className={styles.secondary} disabled={busy} onClick={() => submit(pendingChoice)}>Retry saving answer</button>}
        </div>}
        <div role="status" aria-live="polite" aria-atomic="true" data-game-announcement>
        {answer && <GameFeedback correct={answer.feedback.isCorrect} xp={answer.feedback.isCorrect ? answer.feedback.xpEarned : 0}
          answer={!answer.feedback.isCorrect ? String(options.find(o => o.id === String(answer.feedback.correctAnswerId))?.text || answer.feedback.correctAnswerId) : undefined}
          explanation={answer.feedback.explanation} reference={answer.feedback.scriptureReference} translation={answer.feedback.translation} />}
        </div>
        {answer && <div className={styles.gameFooter}><button data-testid="quiz-next" className={styles.action} onClick={next} disabled={busy || !reading.ready}>
          {busy ? 'Saving…' : index === session.questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
          {!reading.ready ? <span aria-hidden="true"> · {reading.seconds}s</span> : <ArrowRight size={18} aria-hidden="true" />}
        </button></div>}
      </section>
    </PlayFrame>
  );
}

export default function QuizPage() {
  return <Suspense fallback={<PlayLoading kind="quiz" />}><Quiz /></Suspense>;
}
