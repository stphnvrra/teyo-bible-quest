'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, XCircle, RotateCcw, LockKeyhole, LockKeyholeOpen, MapPin } from 'lucide-react';
import { LevelEmblem } from './artwork';
import { useMotion } from '@/components/providers/MotionProvider';
import { useLandingPlayer } from './player-context';
import { authHref } from '@/lib/auth/return-path';
import { modeAction } from '@/lib/game/quest-overview';
import styles from './landing.module.css';

export function GoldCoin({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="34" r="29" fill="#98620b" />
    <circle cx="32" cy="30" r="28" fill="#e8b63c" stroke="#a87508" strokeWidth="2" />
    <circle cx="32" cy="30" r="22" fill="#ffe18a" stroke="#bc851a" strokeWidth="1.5" />
    <path d="M32 12 36 25 49 30 36 35 32 48 27 35 14 30 27 25Z" fill="#b57b12" stroke="#98620b" />
  </svg>;
}

export function MatchingPreview() {
  const [first, setFirst] = useState<number | null>(null);
  const [matched, setMatched] = useState(false);
  function pick(index: number) {
    if (matched || first === index) {
      setFirst(null);
      setMatched(false);
    } else if (first === null) setFirst(index);
    else setMatched(true);
  }
  return <div className={styles.tiles} role="group" aria-label="Matching demo">
    {['Fishing boat', 'Sea of Galilee'].map((label, i) =>
      <button key={label} type="button" aria-pressed={matched || first === i}
        aria-label={matched ? 'Reset match, ' + label : label} onClick={() => pick(i)} />)}
    {matched && <span className={styles.matchLine} aria-hidden="true">✓</span>}
    <span role="status">{matched ? 'Matched! Tap to reset' : first === null ? 'Try a match' : 'Pick the other tile'}</span>
  </div>;
}

export function GameplayPreview() {
  const [answer, setAnswer] = useState<number | null>(null);
  const { player, status } = useLandingPlayer();
  const quiz = player?.overview?.modes.find(mode => mode.mode === 'quiz');
  const playHref = player ? quiz ? modeAction(quiz, player.overview?.attempts ?? []).href : '/dashboard' : authHref('/register', '/quiz');
  const choices = ['Bethlehem', 'Cana', 'Jerusalem', 'Nazareth'];
  const correct = answer === 1;
  return <section id="preview" className={styles.previewSection} data-reveal>
    <div className={styles.previewCopy}>
      <p className={styles.eyebrow}>Interactive Demo</p>
      <h2>Try a Bible Challenge</h2>
      <p>Get a taste of Bible Trivia. Choose an answer and explore the Scripture behind it.</p>
      <span className={styles.previewNote}><BookOpen size={19} aria-hidden="true" /> Bible Trivia · No account needed</span>
    </div>
    <div className={styles.demo}>
      <div className={styles.demoHeader}><span><BookOpen size={18} aria-hidden="true" /> Level 1 · Question 1/1</span>
        <strong key={String(correct)} className={correct ? styles.earned : undefined} aria-live="polite">
          <GoldCoin />{correct ? 10 : 0} demo XP
        </strong></div>
      <div className={styles.demoTrack}><span style={{ width: answer === null ? "0%" : "100%" }} /></div>
      <h3>Where did Jesus perform His first recorded miracle?</h3>
      <div className={styles.demoChoices} role="group" aria-label="Demo answers">
        {choices.map((choice, i) => <button key={choice} type="button" aria-pressed={answer === i}
          className={answer === null ? '' : i === 1 ? styles.correct : i === answer ? styles.incorrect : ''}
          disabled={answer !== null} onClick={() => setAnswer(i)}>
          <span className={styles.choiceLetter}>{String.fromCharCode(65 + i)}</span>{choice}
          {answer !== null && i === 1 && <CheckCircle2 size={19} aria-label="Correct answer" />}
          {answer === i && !correct && <XCircle size={19} aria-label="Incorrect answer" />}
        </button>)}
      </div>
      <div aria-live="polite">
        {answer !== null && <div className={styles.demoFeedback}>
          {correct && <GoldCoin className={styles.demoCoin} />}
          <div><strong>{correct ? 'Correct!' : 'The answer is Cana.'}</strong>
            <p>John describes Jesus turning water into wine at a wedding in Cana.</p>
            <span>John 2:1–11 · Demo only, no account XP awarded</span></div>
        </div>}
      </div>
      {answer !== null && <div className={styles.demoActions}>
        {status === 'ready' && <Link className={styles.primary} href={playHref} prefetch={false}>Start Full Game <ArrowRight size={17} /></Link>}
        <button className={styles.textButton} onClick={() => setAnswer(null)}><RotateCcw size={16} /> Try again</button>
      </div>}
      {status === 'error' && <p>Account status is unavailable. You can still try the demo.</p>}
    </div>
  </section>;
}

const scenes = [
  { title: 'Bethlehem', ref: 'Luke 2:4–7', image: 'bethlehem', text: 'Luke places the birth of Jesus in Bethlehem, where Mary laid him in a manger.' },
  { title: 'Galilee', ref: 'Matthew 4:18–22', image: 'galilee', text: 'Along the Sea of Galilee, Jesus called fishermen to follow him.' },
  { title: 'The Sermon on the Mount', ref: 'Matthew 5–7', image: 'hillside', text: 'On a mountainside, Jesus taught his disciples about life in the kingdom of heaven.' },
  { title: 'Jerusalem', ref: 'John 12:12–19', image: 'jerusalem', text: 'John recounts the crowd welcoming Jesus as he entered Jerusalem.' },
  { title: 'The Resurrection', ref: 'John 20', image: 'tomb', text: 'John describes Mary Magdalene discovering the empty tomb and encountering the risen Jesus.' },
];

export function ScriptureGallery() {
  const [index, setIndex] = useState(0);
  const [displayed, setDisplayed] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  function select(next: number) {
    if (next === previous) {
      setPrevious(displayed);
      setDisplayed(next);
    }
    setIndex(next);
  }

  return <section className={styles.storySection} id="scripture" data-reveal>
    <div className={styles.sectionHeading}><p className={styles.eyebrow}>Bible atlas</p>
      <h2>Explore the World of Scripture</h2><p>Travel through biblical stories, people, and places in this illustrated gallery.</p></div>
    <div className={styles.storyGallery}>
      <div className={styles.storyImage}>
        {scenes.map((item, i) => (i === displayed || i === index || i === previous) &&
          <Image key={item.image} src={`/assets/landing/${item.image}.webp`} alt="" fill
            sizes="(max-width: 760px) 100vw, (min-width: 1280px) 800px, 65vw"
            className={i === displayed ? styles.currentScene : i === previous ? styles.oldScene : styles.incomingScene}
            onLoad={() => { if (i === index && i !== displayed) { setPrevious(displayed); setDisplayed(i); } }} />)}
      </div>
      <div className={styles.storyText} aria-live="polite">
        {/* Share a grid cell so the longest caption reserves space for the controls. */}
        {scenes.map((scene, i) => <div key={scene.title} aria-hidden={index !== i}>
        <span className={styles.sceneNumber}><MapPin size={16} aria-hidden="true" /> Scene {String(i + 1).padStart(2, '0')} / 05</span>
        <h3>{scene.title}</h3><p>{scene.text}</p><span className={styles.reference}><BookOpen size={17} /> {scene.ref}</span>
        </div>)}
      </div>
    </div>
    <div className={styles.galleryControls}>
      <button aria-label="Previous scene" onClick={() => select((index + scenes.length - 1) % scenes.length)}><ArrowLeft size={20} /></button>
      <div className={styles.sceneDots}>{scenes.map((s, i) => <button key={s.title} aria-label={s.title} aria-current={index === i ? 'true' : undefined} onClick={() => select(i)} />)}</div>
      <button aria-label="Next scene" onClick={() => select((index + 1) % scenes.length)}><ArrowRight size={20} /></button>
    </div>
  </section>;
}

export function ProgressionShowcase() {
  const section = useRef<HTMLElement>(null);
  const [step, setStep] = useState(8);
  const { disabled } = useMotion();
  const [run, setRun] = useState(0);
  const seen = useRef(false);
  useEffect(() => {
    if (!section.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && !seen.current) {
        seen.current = true;
        if (!disabled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setRun(n => n + 1);
      }
    }, { threshold: .25 });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [disabled]);
  useEffect(() => {
    if (!run || disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers = Array.from({ length: 9 }, (_, i) => window.setTimeout(() => setStep(i), i === 0 ? 0 : 275 + i * 120));
    return () => timers.forEach(window.clearTimeout);
  }, [run, disabled]);
  function replay() {
    if (disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setStep(8); return; }
    setStep(0); setRun(n => n + 1);
  }
  return <section ref={section} className={styles.progressSection} id="progress" data-reveal>
    <Image src="/assets/illustrations/golden-trail.webp" alt="" fill sizes="100vw" className={styles.trail} />
    <div><p className={styles.eyebrow}>Progression demo</p><h2>Earn XP. Unlock Levels.</h2>
      <p>Collect XP with each correct answer. Get 8 of 10 right in Bible Trivia to unlock Level 2.</p>
      <button className={styles.textButton} onClick={replay}><RotateCcw size={17} /> Replay demo</button></div>
    <div className={styles.progressDemo} data-complete={step === 8}>
      <div className={styles.progressTop}><GoldCoin key={run} className={run ? styles.reward : styles.progressCoin} /><strong>{step * 10} XP</strong><span><CheckCircle2 size={17} aria-hidden="true"/> {step === 0 ? 'Correct!' : `${step} correct`}</span></div>
      <div className={styles.progressTrack} role="progressbar" aria-label="Example level progress" aria-valuemin={0} aria-valuemax={10} aria-valuenow={step}><span style={{ width: step * 10 + '%' }} /></div>
      <p>{step} of 10 correct · 80% required</p>
      <div key={run} className={styles.levelPath}>
        <span><LevelEmblem level={1} unlocked /> Level 1</span><ArrowRight size={18} />
        <span className={step >= 8 ? styles.unlocked : undefined}><LevelEmblem level={2} unlocked={step >= 8} /> {step >= 8 ? <LockKeyholeOpen size={15} aria-label="Unlocked" /> : <LockKeyhole size={15} />} Level 2</span><ArrowRight size={18} />
        <span><LevelEmblem level={3} unlocked={false} /> Level 3</span>
      </div>
    </div>
  </section>;
}

export function LandingMotion() {
  const { disabled } = useMotion();
  useEffect(() => {
    if (disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        (entry.target as HTMLElement).classList.remove(styles.waiting);
        observer.unobserve(entry.target);
      }
    }, { threshold: .08 });
    elements.forEach(el => {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add(styles.waiting); observer.observe(el); }
    });
    return () => { observer.disconnect(); elements.forEach(el => el.classList.remove(styles.waiting)); };
  }, [disabled]);
  return null;
}
