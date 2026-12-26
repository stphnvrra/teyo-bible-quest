'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { BrandWordmark } from '@/components/layout/brand-wordmark';
import { FaithLoader } from '@/components/ui/FaithLoader';
import { useGameAudio } from '@/hooks/use-game-audio';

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
};
type Session = { sessionId: string; questions: Question[]; totalQuestions: number; difficulty?: string };
type Result = { correctAnswers: number; totalQuestions: number; xpEarned: number };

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
  const mode = params.get('mode') || 'quiz';
  const topic = params.get('topic') || '';
  const difficulty = params.get('difficulty') || '';
  const rawCount = Number(params.get('count') || 10);
  const questionCount = Number.isInteger(rawCount) && rawCount >= 1 && rawCount <= 50 ? rawCount : 10;
  const queryClient = useQueryClient();
  const audio = useGameAudio();
  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected: string; feedback: Feedback }>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [pendingChoice, setPendingChoice] = useState<string | null>(null);
  const busyRef = useRef(false);
  const questionStart = useRef(0);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setError('');
      setSession(null);
      setIndex(0);
      setAnswers({});
      setResult(null);
      setPendingChoice(null);
    });
    request('/api/quiz/preload', 'POST', {
      mode, ...(topic && { topic }), ...(difficulty && { difficulty }), questionCount,
    }).then((data: Session) => {
      if (!active) return;
      if (!data.questions?.length) throw new Error('No questions are available for this game yet.');
      setSession(data);
      questionStart.current = Date.now();
    }).catch((err: Error) => {
      if (active) setError(err.message || 'Unable to start the quiz.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mode, topic, difficulty, questionCount, retry]);

  const question = session?.questions[index];
  const answer = question ? answers[question.id] : undefined;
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
      if (feedback.isCorrect) { audio.playCorrect(); audio.playXP(); } else audio.playIncorrect();
      queryClient.invalidateQueries({ queryKey: ['user'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this answer.');
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function next() {
    if (!session || !answer || busyRef.current) return;
    if (index < session.questions.length - 1) {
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
      setResult(completed);
      audio.playCompletion();
      queryClient.invalidateQueries({ queryKey: ['user'] });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not finish the quiz.'); }
    finally { busyRef.current = false; setBusy(false); }
  }

  if (loading) return <FaithLoader fullScreen size="lg" />;
  if (!session || !question) return (
    <main className="game-screen game-centered">
      <section className="quest-panel p-6 text-center">
        <BookOpen className="mx-auto mb-3" aria-hidden="true" />
        <h1 className="text-xl font-bold">Quiz unavailable</h1>
        <p role="alert" className="my-3">{error || 'No questions are available yet.'}</p>
        <button className="quest-action" onClick={() => setRetry(n => n + 1)}>Try again</button>
        <Link className="quest-secondary mt-3" href="/dashboard">Back to home</Link>
      </section>
    </main>
  );

  if (result) return (
    <main className="game-screen game-centered">
      <section className="quest-panel quest-celebrate p-6 text-center" aria-live="polite">
        <div className="quest-medal"><img src="/assets/illustrations/scripture-reward.webp" alt="" width="112" height="112" /></div>
        <p className="quest-kicker">Round complete</p>
        <h1 className="text-3xl font-black">Quiz complete!</h1>
        <p className="my-3">{result.correctAnswers} of {result.totalQuestions} correct</p>
        <p className="quest-reward"><Sparkles size={20} /> +{result.xpEarned} XP</p>
        <button className="quest-action mt-5" onClick={() => setRetry(n => n + 1)}><RotateCcw size={18} /> Play again</button>
        <Link className="quest-secondary mt-3" href="/dashboard">Return home</Link>
      </section>
    </main>
  );

  return (
    <main className="game-screen">
      <header className="quest-header">
        <div className="quest-header-inner">
          <Link href="/dashboard" className="quest-back"><ArrowLeft size={18} /> <span>Back</span></Link>
          <BrandWordmark size="compact" />
          <span className="quest-counter">{index + 1} / {session.questions.length}</span>
        </div>
        <div className="quest-progress" role="progressbar" aria-label="Quiz progress" aria-valuenow={index + 1} aria-valuemax={session.questions.length}>
          <span style={{ width: `${((index + 1) / session.questions.length) * 100}%` }} />
        </div>
      </header>
      <div className="quest-content">
        <section className="quest-panel">
          <div className="quest-kicker"><BookOpen size={16} /> {question.type.replace('_', ' ')}</div>
          <h1 className="quest-question">{question.question}</h1>
          <div className="grid gap-3" aria-label="Answer choices">
            {options.map((option, i) => {
              const correct = !!answer && String(answer.feedback.correctAnswerId) === option.id;
              const wrong = !!answer && answer.selected === option.id && !correct;
              return (
                <button key={option.id} type="button" className={`quest-option ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''}`}
                  data-testid="quiz-answer" disabled={!!answer || busy || pendingChoice !== null} onClick={() => submit(option.id)}>
                  <span className="quest-letter">{String.fromCharCode(65 + i)}</span>
                  <span className="flex-1">{option.text}</span>
                  {correct && <CheckCircle2 size={21} aria-label="Correct answer" />}
                  {wrong && <XCircle size={21} aria-label="Incorrect answer" />}
                </button>
              );
            })}
          </div>
          {busy && !answer && <p className="mt-3 text-sm" role="status">Checking your answer…</p>}
          {error && <div className="quest-error mt-4" role="alert">
            <p>{error}</p>
            {pendingChoice !== null && <button className="quest-secondary mt-2" disabled={busy} onClick={() => submit(pendingChoice)}>Retry saving answer</button>}
          </div>}
          {answer && <div className="quest-feedback mt-4" role="status" aria-live="polite">
            <h2 className="font-bold">{answer.feedback.isCorrect ? 'Correct!' : 'Keep learning'}</h2>
            {answer.feedback.isCorrect && <p className="quest-reward quest-reward-pop mt-2"><Sparkles size={16} /> +{answer.feedback.xpEarned} XP</p>}
            {!answer.feedback.isCorrect && <p className="mt-1">Correct answer: {options.find(o => o.id === String(answer.feedback.correctAnswerId))?.text || answer.feedback.correctAnswerId}</p>}
            <p className="mt-2">{answer.feedback.explanation}</p>
            <p className="mt-2 text-sm font-semibold">{answer.feedback.scriptureReference}{answer.feedback.translation && ` · ${answer.feedback.translation}`}</p>
          </div>}
          {answer && <button data-testid="quiz-next" className="quest-action mt-4" onClick={next} disabled={busy}>
            {busy ? 'Saving…' : index === session.questions.length - 1 ? 'Finish quiz' : 'Next question'} <ArrowRight size={18} />
          </button>}
        </section>
      </div>
    </main>
  );
}

export default function QuizPage() {
  return <Suspense fallback={<FaithLoader fullScreen size="lg" />}><Quiz /></Suspense>;
}
