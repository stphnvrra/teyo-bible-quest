'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, LockKeyhole, RotateCcw, UnlockKeyhole, XCircle } from 'lucide-react';
import { PASS_SCORE } from '@/lib/game/levels';
import { ResultsArtwork } from './ResultsArtwork';
import styles from './quiz-results.module.css';

type Result = { correctAnswers: number; totalQuestions: number; xpEarned: number; passed?: boolean; nextLevel?: number | null; achievementXp?: number };
type ReviewQuestion = { id: string; question: string; correct?: boolean; selected?: string; correctAnswer?: string; explanation?: string; reference?: string; translation?: string };
type Filter = 'all' | 'incorrect' | 'correct';

// Study numbers identify source records. Preserve meaningful chapter labels.
export function displayQuestion(question: string) {
  return question.replace(/\(([^()]*)\)/g, (whole, contents: string) => {
    if (!/\bStudy\s*#\d+/i.test(contents)) return whole;
    const remaining = contents.split(',').map(part => part.trim()).filter(part => !/^Study\s*#\d+$/i.test(part) && !/^Ch\.\s*\d+$/i.test(part));
    return remaining.length ? `(${remaining.join(', ')})` : '';
  }).replace(/\s+([:,.?!])/g, '$1').replace(/ {2,}/g, ' ').trim();
}

export function QuizResults({ result, level, mode, title, questions, onReplay }: {
  result: Result; level: number; mode: string; title: string; questions: ReviewQuestion[]; onReplay: () => void;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [showUnlockMotion, setShowUnlockMotion] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const heading = useRef<HTMLHeadingElement>(null);
  const review = useRef<HTMLElement>(null);
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const total = result.totalQuestions;
  const accuracy = total ? Math.round(100 * result.correctAnswers / total) : 0;
  // The server compares the rounded percentage with PASS_SCORE.
  const required = Array.from({ length: total + 1 }, (_, i) => i).find(n => total > 0 && Math.round(100 * n / total) >= PASS_SCORE) ?? 0;
  const correctCount = questions.filter(q => q.correct === true).length;
  const incorrectCount = questions.filter(q => q.correct === false).length;
  const visible = questions.filter(q => filter === 'all' || q.correct === (filter === 'correct'));
  const passed = result.passed === true;
  const next = result.nextLevel;
  useEffect(() => {
    if (!next) return;
    const timer = window.setTimeout(() => setShowUnlockMotion(false), 1400);
    return () => window.clearTimeout(timer);
  }, [next]);
  function showReview() {
    review.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
    reviewTitle.current?.focus({ preventScroll: true });
  }
  function toggle(id: string) {
    setExpanded(prev => { const copy = new Set(prev); if (copy.has(id)) copy.delete(id); else copy.add(id); return copy; });
  }
  return <div className={styles.results} data-quiz-results data-motion-skipped={!showUnlockMotion || undefined}>
    <section className={styles.hero}>
      <div className={styles.heroText}>
        <p className={styles.kicker}>Round complete · {title} · Level {level}</p>
        <h1 ref={heading} tabIndex={-1}>{passed ? `Level ${level} completed!` : result.passed === false ? 'Practice complete' : 'Quiz complete!'}</h1>
        <p>You answered {result.correctAnswers} of {total} questions correctly. {result.passed === false ? 'Review your answers to prepare for your next attempt.' : 'Explore what you learned this round.'}</p>
      </div>
      <ResultsArtwork passed={passed} />
    </section>
    <section className={styles.metrics} aria-label="Results summary">
      <div className={styles.metric}><span className={styles.checkMark}><Check size={24} aria-hidden="true" /></span>
        <div><strong>{result.correctAnswers} / {total}</strong><span>Correct answers</span></div></div>
      <div className={styles.metric}><svg className={styles.ring} viewBox="0 0 48 48" aria-hidden="true">
        <circle className={styles.ringTrack} cx="24" cy="24" r="19" />
        <circle className={styles.ringFill} cx="24" cy="24" r="19" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - accuracy} />
      </svg><div><strong>{accuracy}%</strong><span>Accuracy</span></div></div>
      <div className={styles.metric}><svg className={styles.coin} viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="25" r="21" fill="#a87508" />
        <circle cx="24" cy="22" r="20" fill="#edbd42" stroke="#a87508" strokeWidth="2" />
        <circle cx="24" cy="22" r="15" fill="#f6d87a" stroke="#c08d21" />
        <path d="m24 9 3.5 9 9 4-9 3.5-3.5 9-3.5-9-9-3.5 9-4z" fill="#b78013" stroke="#966607" />
      </svg><div><strong>+{result.xpEarned + (result.achievementXp || 0)} XP</strong><span>Earned this round</span></div></div>
    </section>
    <section className={styles.progress} aria-label="Level progress">
      <div className={styles.progressHeading}><h2>Level progress</h2><span>Level {level} · {passed ? 'Completed' : 'Current'}</span></div>
      <div className={styles.progressTrack} role="progressbar" aria-label="Attempt accuracy" aria-valuenow={accuracy} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: accuracy + '%' }} /><i style={{ left: PASS_SCORE + '%' }} />
      </div>
      <div className={styles.progressInfo}><strong>{accuracy}% achieved · {PASS_SCORE}% required</strong></div>
      {result.passed === false && <p><LockKeyhole size={16} aria-hidden="true" /> Answer at least {required} of {total} questions correctly to {level < 5 ? `unlock Level ${level + 1}` : 'pass this level'}.</p>}
      {next && <div className={showUnlockMotion ? styles.unlock : styles.unlock + ' ' + styles.still}>
        <span><CheckCircle2 size={19} aria-hidden="true" /> Level {level} completed</span>
        <i aria-hidden="true" /><span><UnlockKeyhole size={19} aria-hidden="true" /> Level {next} unlocked</span>
        {showUnlockMotion && <button className={styles.skipMotion} onClick={() => setShowUnlockMotion(false)}>Skip animation</button>}
      </div>}
      {next && mode === 'daily_challenge' && <p>Return after the next UTC day begins to play the next daily challenge.</p>}
    </section>
    <div className={styles.actions}>
      {mode === 'daily_challenge' ? <Link className={styles.primary} href="/daily">View daily challenge <ArrowRight size={18} /></Link> :
        next ? <Link className={styles.primary} href={`/quiz?mode=${encodeURIComponent(mode)}&level=${next}`} prefetch={false}>Continue to Level {next} <ArrowRight size={18} /></Link> :
        passed ? <Link className={styles.primary} href="/dashboard">Return Home <ArrowRight size={18} /></Link> :
        <button className={styles.primary} onClick={onReplay}><RotateCcw size={18} /> Retry Level {level}</button>}
      {passed && !next && mode !== 'daily_challenge' && <button className={styles.secondary} onClick={onReplay}><RotateCcw size={18} /> Play Again</button>}
      <button className={styles.secondary} onClick={showReview}>Review answers</button>
      {!(passed && !next && mode !== 'daily_challenge') && <Link className={styles.textLink} href="/dashboard">Return Home</Link>}
    </div>
    <section className={styles.review} ref={review} aria-labelledby="review-title">
      <h2 id="review-title" ref={reviewTitle} tabIndex={-1}>Review your answers</h2>
      <p>Explore the explanations and Scripture references from this round.</p>
      <p className={styles.counts}>{correctCount} correct · {incorrectCount} incorrect</p>
      <div className={styles.reviewTools}>
        <div className={styles.filters} aria-label="Filter answers">
          {([['all', 'All', questions.length], ['incorrect', 'Incorrect', incorrectCount], ['correct', 'Correct', correctCount]] as const).map(([id, label, count]) =>
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} ({count})</button>)}
        </div>
        <div className={styles.expandTools}>
          <button onClick={() => setExpanded(prev => new Set([...prev, ...visible.map(q => q.id)]))}>Expand all</button>
          <button onClick={() => setExpanded(new Set())}>Collapse all</button>
        </div>
      </div>
      <div className={styles.items}>
        {visible.map(q => {
          const open = expanded.has(q.id);
          const number = String(questions.indexOf(q) + 1).padStart(2, '0');
          const status = q.correct === true ? 'Correct' : q.correct === false ? 'Incorrect' : 'Unrecorded';
          const Icon = q.correct ? CheckCircle2 : XCircle;
          return <article key={q.id} className={styles.item} data-status={status.toLowerCase()}>
            <button className={styles.itemButton} aria-expanded={open} aria-controls={`review-${q.id}`} onClick={() => toggle(q.id)}>
              <span className={styles.itemHeading}><span>Question {number}</span><span className={styles.status}>{q.correct !== undefined && <Icon size={17} aria-hidden="true" />}{status}</span></span>
              <span className={styles.questionText}>{displayQuestion(q.question)}</span>
              <ChevronDown className={styles.chevron} size={20} aria-hidden="true" />
            </button>
            <div id={`review-${q.id}`} className={styles.detail} aria-hidden={!open} inert={!open}>
              <div className={styles.detailClip}><div className={styles.detailContent}>
              <dl>
                {q.selected !== undefined && <div><dt>Your answer</dt><dd>{q.selected}</dd></div>}
                {q.correct === false && q.correctAnswer !== undefined && <div><dt>Correct answer</dt><dd>{q.correctAnswer}</dd></div>}
              </dl>
              {q.explanation && <div><h3>Explanation</h3><p>{q.explanation}</p></div>}
              {q.reference && <div className={styles.reference}><BookOpen size={19} aria-hidden="true" /><div><strong>Scripture reference</strong><span>{q.reference}{q.translation && ` · ${q.translation}`}</span></div></div>}
              </div></div>
            </div>
          </article>;
        })}
        {!visible.length && <p>No answers match this filter.</p>}
      </div>
    </section>
  </div>;
}
