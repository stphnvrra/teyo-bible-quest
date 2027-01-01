'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, RotateCcw } from 'lucide-react';
import { CompactResults } from './CompactResults';
import { MotionDisclosure } from '@/components/ui/MotionDisclosure';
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

export function QuizResults({ result, level, mode, title: gameName, questions, onReplay }: {
  result: Result; level: number; mode: string; title: string; questions: ReviewQuestion[]; onReplay: () => void;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (reviewOpen) reviewTitle.current?.focus({ preventScroll: true }); }, [reviewOpen]);
  const total = result.totalQuestions;
  const accuracy = total ? Math.round(100 * result.correctAnswers / total) : 0;
  const correctCount = questions.filter(q => q.correct === true).length;
  const incorrectCount = questions.filter(q => q.correct === false).length;
  const visible = questions.filter(q => filter === 'all' || q.correct === (filter === 'correct'));
  const passed = result.passed === true;
  const next = result.nextLevel;
  const daily = mode === 'daily_challenge';
  const title = daily ? 'Challenge Complete' : passed ? (!next ? 'All Levels Complete' : `Level ${level} Complete`) : result.passed === false ? 'Practice Complete' : 'Quiz complete!';
  const primary = daily ? <Link className={styles.primary} href="/daily">View daily challenge <ArrowRight size={18} /></Link>
    : next ? <Link className={styles.primary} href={`/quiz?mode=${encodeURIComponent(mode)}&level=${next}`} prefetch={false}>Continue to Level {next} <ArrowRight size={18} /></Link>
    : passed ? <Link className={styles.primary} href="/dashboard">Home</Link>
    : <button className={styles.primary} onClick={onReplay}><RotateCcw size={18} /> Retry Level {level}</button>;
  function toggle(id: string) {
    setExpanded(prev => { const copy = new Set(prev); if (copy.has(id)) copy.delete(id); else copy.add(id); return copy; });
  }
  return <CompactResults title={title} gameName={gameName} correct={result.correctAnswers} total={total} accuracy={accuracy}
    xp={result.xpEarned + (result.achievementXp || 0)} level={level} passed={result.passed} next={next}
    daily={daily} homePrimary={passed && !next && !daily} primary={primary} onReplay={onReplay} onReview={() => setReviewOpen(v => !v)} reviewOpen={reviewOpen}>
    <MotionDisclosure open={reviewOpen} id="answer-review"><section className={styles.review} aria-labelledby="review-title">
      <h2 id="review-title" ref={reviewTitle} tabIndex={-1}>Answer Review</h2>
      <div className={styles.filters} aria-label="Filter answers">
        {([['all', 'All', questions.length], ['incorrect', 'Incorrect', incorrectCount], ['correct', 'Correct', correctCount]] as const).map(([id, label, count]) =>
          <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} ({count})</button>)}
      </div>
      <div className={styles.items}>
        {visible.map(q => {
          const open = expanded.has(q.id);
          const number = String(questions.indexOf(q) + 1).padStart(2, '0');
          const status = q.correct === true ? 'Correct' : q.correct === false ? 'Incorrect' : 'Unrecorded';
          return <article key={q.id} className={styles.item} data-status={status.toLowerCase()}>
            <button className={styles.itemButton} aria-expanded={open} aria-controls={`review-${q.id}`} onClick={() => toggle(q.id)}>
              <span className={styles.itemHeading}>{number} · {status}</span>
              <span className={styles.questionText}>{displayQuestion(q.question)}</span>
              <ChevronDown className={styles.chevron} size={20} aria-hidden="true" />
            </button>
            <div id={`review-${q.id}`} className={styles.detail} aria-hidden={!open} inert={!open}>
              <div className={styles.detailClip}><div className={styles.detailContent}>
                {q.selected !== undefined && <div><strong>Your answer</strong><p>{q.selected}</p></div>}
                {q.correct === false && q.correctAnswer !== undefined && <div><strong>Correct answer</strong><p>{q.correctAnswer}</p></div>}
                {q.explanation && <div><strong>Explanation</strong><p>{q.explanation}</p></div>}
                {q.reference && <div className={styles.reference}><strong>Scripture</strong><p>{q.reference}{q.translation && ` · ${q.translation}`}</p></div>}
              </div></div>
            </div>
          </article>;
        })}
        {!visible.length && <p>No answers match this filter.</p>}
      </div>
    </section></MotionDisclosure>
  </CompactResults>;
}
