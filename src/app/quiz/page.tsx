'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { BibleEmblem as BookOpen, XpCoin } from '@/components/icons/game-icons';
import { PlayFrame, PlayLoading } from '@/components/game/play-frame';
import styles from '@/components/game/play.module.css';
import { useReadingTimer } from '@/components/game/AnswerReadingTimer';
import { modeName, type QuestMode } from '@/lib/game/levels';
import { QuizResults, displayQuestion } from '@/components/game/QuizResults';
import { useGameAudio } from '@/hooks/use-game-audio';
import { notifyPlayerTabs } from '@/lib/cache/tab-events';
import { resumeQuizIndex } from '@/lib/game/resume-position';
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
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.error?.message || 'Could not save your progress. Please try again.');
  return result.data;
}

function Quiz() {
  const params = useSearchParams();
  const router = useRouter();
  const attemptId = params.get('attempt');
  const mode = params.get('mode') || 'quiz';
  const topic = params.get('topic') || '';
  const difficulty = params.get('difficulty') || '';
  const level = Math.max(1, Math.min(5, Number(params.get('level')) || 1));
  const rawCount = Number(params.get('count') || 10);
  const questionCount = Number.isInteger(rawCount) && rawCount >= 1 && rawCount <= 50 ? rawCount : 10;
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const audio = useGameAudio();
  const { notify } = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected: string; feedback: Feedback }>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [pendingChoice, setPendingChoice] = useState<string | null>(null);
  const [earned, setEarned] = useState(0);
  const [xp, setXp] = useState<number | null>(null);
  const [reward, setReward] = useState<{ id: string; amount: number } | null>(null);
  const busyRef = useRef(false);
  const questionStart = useRef(0);
  const startRequest = useRef<{ key: string; promise: Promise<Session> } | null>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setError('');
      setSession(null);
      setIndex(0);
      setAnswers({});
      setEarned(0);
      setResult(null);
      setPendingChoice(null);
    });
    // Reuse the in-flight start during React's effect replay. Starting a round writes server state.
    const key = JSON.stringify([mode, topic, difficulty, questionCount, level, attemptId, retry]);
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
      setIndex(resumeQuizIndex(data.questions, saved));
      setXp(data.totalXp ?? null);
      setReward(null);
      questionStart.current = Date.now();
    }).catch((err: Error) => {
      if (active) setError(err.message || 'Unable to start the quiz.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mode, topic, difficulty, questionCount, level, attemptId, retry]);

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
      setAnswers(prev => ({ ...prev, [question.id]: { selected: choice, feedback } }));
      setPendingChoice(null);
      setEarned(n => n + Math.max(0, feedback.xpEarned || 0));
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
      setIndex(resumeQuizIndex(saved.questions, savedAnswers));
      setXp(saved.totalXp ?? null);
      setPendingChoice(null);
      setReward(null);
      questionStart.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reload saved progress.');
    } finally { busyRef.current = false; setBusy(false); }
  }

  if (loading) return <PlayLoading kind="quiz" />;
  if (!session || !question) return (
    <PlayFrame kind="quiz">
      <section className={`${styles.panel} ${styles.result}`}>
        <BookOpen className={styles.medal} aria-hidden="true" size={48} />
        <h1 className={styles.question}>Quiz unavailable</h1>
        <p role="alert" className={styles.error}>{error || 'No questions are available yet.'}</p>
        <button className={styles.action} onClick={() => setRetry(n => n + 1)}>Try again</button>
        <div><Link className={styles.secondary} href="/dashboard">Back to dashboard</Link></div>
      </section>
    </PlayFrame>
  );

  if (result) return (
    <PlayFrame results kind="quiz" title={modeName[gameMode as QuestMode] || 'Bible Trivia'} level={session.level ?? level} xp={xp} current={session.questions.length} total={session.questions.length}>
      <QuizResults result={result} level={session.level ?? level} mode={gameMode} title={modeName[gameMode as QuestMode] || 'Bible Trivia'}
        questions={session.questions.map(q => {
          const answer = answers[q.id];
          const choices = q.type === 'fill_blank' ? q.fillBlankOptions?.map((text, i) => ({ id: String(i), text })) : q.options;
          return { id: q.id, question: q.question, correct: answer?.feedback.isCorrect,
            selected: choices?.find(o => o.id === answer?.selected)?.text,
            correctAnswer: choices?.find(o => o.id === String(answer?.feedback.correctAnswerId))?.text,
            explanation: answer?.feedback.explanation, reference: answer?.feedback.scriptureReference,
            translation: answer?.feedback.translation };
        })} onReplay={() => {
          if (attemptId) router.replace(`/quiz?mode=${encodeURIComponent(gameMode)}&level=${session.level}`);
          else setRetry(n => n + 1);
        }} />
    </PlayFrame>
  );

  return (
    <PlayFrame kind="quiz" title={modeName[gameMode as QuestMode] || 'Bible Trivia'} level={session.level ?? level} xp={xp} reward={reward} earned={earned} current={index + 1} total={session.questions.length} confirmExit saving={busy || pendingChoice !== null}>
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
        {busy && !answer && <p className="mt-3 text-sm" role="status">Checking your answer…</p>}
        {error && <div className={styles.error} role="alert">
          <p>{error}</p>
          {pendingChoice !== null && <button className={styles.secondary} disabled={busy} onClick={reloadProgress}>Reload saved progress</button>}
          {pendingChoice !== null && <button className={styles.secondary} disabled={busy} onClick={() => submit(pendingChoice)}>Retry saving answer</button>}
        </div>}
        {answer && <div className={styles.feedback + " " + (answer.feedback.isCorrect ? styles.feedbackCorrect : styles.feedbackWrong)} data-xp-source role="status" aria-live="polite">
          <h2>{answer.feedback.isCorrect ? 'Correct!' : 'Incorrect'}</h2>
          {answer.feedback.isCorrect && answer.feedback.xpEarned > 0 && <p className={`${styles.reward} ${styles.appear}`}><XpCoin size={16} aria-hidden="true" /> +{answer.feedback.xpEarned} XP</p>}
          {!answer.feedback.isCorrect && <p>Correct answer: {options.find(o => o.id === String(answer.feedback.correctAnswerId))?.text || answer.feedback.correctAnswerId}</p>}
          <p className="mt-2">{answer.feedback.explanation}</p>
          <p className="mt-2 text-sm font-semibold">{answer.feedback.scriptureReference}{answer.feedback.translation && ` · ${answer.feedback.translation}`}</p>
        </div>}
        {answer && <div className="mt-4"><button data-testid="quiz-next" className={styles.action} onClick={next} disabled={busy || !reading.ready}>
          {busy ? 'Saving…' : index === session.questions.length - 1 ? 'Finish quiz' : 'Next question'}
          {!reading.ready ? <span aria-hidden="true"> · {reading.seconds}s</span> : <ArrowRight size={18} aria-hidden="true" />}
        </button></div>}
      </section>
    </PlayFrame>
  );
}

export default function QuizPage() {
  return <Suspense fallback={<PlayLoading kind="quiz" />}><Quiz /></Suspense>;
}
