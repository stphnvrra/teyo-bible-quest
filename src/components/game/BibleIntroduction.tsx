'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Compass, Sparkles } from 'lucide-react';
import { BibleEmblem } from '@/components/icons/game-icons';
import styles from './introduction.module.css';

export const BIBLE_TOPICS = ['Life of Jesus', 'Old Testament', 'Apostles', 'People and Events', 'Parables'] as const;
const descriptions = [
  'Explore the life and ministry of Jesus in the Gospels.',
  'Discover the stories of Israel, its prophets, and its leaders.',
  'Meet the disciples and learn about the early church.',
  'Explore important people and events across Scripture.',
  'Learn from the stories Jesus used in his teaching.',
];
const scenes = [
  ['Bethlehem', 'Jesus was born in Bethlehem and laid in a manger.', 'Luke 2:4–7'],
  ['Galilee', 'Jesus attended a wedding at Cana in Galilee.', 'John 2:1–11'],
  ['The Sermon on the Mount', 'Jesus taught his disciples on a mountainside.', 'Matthew 5:1–2'],
  ['Jerusalem', 'Jesus entered Jerusalem as the crowd welcomed him.', 'Mark 11:1–11'],
  ['The Resurrection', 'Women found the stone rolled away from Jesus’ tomb.', 'Luke 24:1–8'],
] as const;

export function BibleIntroduction({ onStart, loginHref = '/login' }: { onStart: () => void; loginHref?: string }) {
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState(0);
  const [scene, setScene] = useState(0);
  const titles = ['Begin Your Bible Journey', 'Discover the Stories of the Bible', 'Walk Through the Life of Jesus'];
  return <main className={styles.intro}>
    <section className={styles.card} aria-label="Bible journey introduction">
      <div className={styles.art}>
        <Image src={step === 2 ? '/assets/illustrations/jesus-guide.webp' : '/assets/illustrations/golden-trail.webp'} alt="" fill sizes="(max-width: 760px) 100vw, 48vw" className={styles.image} priority />
        <span className={styles.artLabel}><Sparkles size={17} /> TEYO Bible Quest</span>
      </div>
      <div className={styles.content}>
        <p className={styles.kicker}><Compass size={18} /> Journey introduction</p>
        <div className={styles.progress} aria-label={`Introduction step ${step + 1} of 3`}>
          {[0, 1, 2].map(n => <span key={n} className={n <= step ? styles.active : ''} />)}
        </div>
        <h1>{titles[step]}</h1>
        {step === 0 && <p>Explore Scripture, discover biblical stories, and grow in knowledge through interactive challenges.</p>}
        {step === 1 && <div>
          <p>Choose a topic to preview the stories you can explore.</p>
          <div className={styles.topics}>{BIBLE_TOPICS.map((name, i) => <button key={name} type="button" aria-pressed={topic === i} onClick={() => setTopic(i)}>{name}</button>)}</div>
          <p className={styles.detail} aria-live="polite">{descriptions[topic]}</p>
        </div>}
        {step === 2 && <div className={styles.detail}>
          <p className={styles.sceneTitle}>{scenes[scene][0]}</p>
          <p>{scenes[scene][1]}</p>
          <p><BibleEmblem size={16} className="inline" /> {scenes[scene][2]}</p>
          <div className={styles.sceneNav}>
            <button type="button" disabled={scene === 0} onClick={() => setScene(s => s - 1)} aria-label="Previous scene"><ArrowLeft size={18} /></button>
            <span>{scene + 1} of {scenes.length}</span>
            <button type="button" disabled={scene === scenes.length - 1} onClick={() => setScene(s => s + 1)} aria-label="Next scene"><ArrowRight size={18} /></button>
          </div>
        </div>}
        <div className={styles.actions}>
          {step > 0 && <button type="button" onClick={() => setStep(s => s - 1)}><ArrowLeft size={18} /> Back</button>}
          <button type="button" className={styles.primary} onClick={() => step === 2 ? onStart() : setStep(s => s + 1)}>
            {step === 0 ? 'Start Journey' : step === 1 ? 'Continue' : 'Create Profile'} <ArrowRight size={18} />
          </button>
        </div>
        {step === 0 ? <Link href={loginHref}>Log In</Link> : <button type="button" className={styles.skip} onClick={onStart}>Skip introduction</button>}
      </div>
    </section>
  </main>;
}

export function JourneyWelcome({ name, destination }: { name: string; destination?: string }) {
  return <main className={styles.intro}><section className={styles.welcome}>
    <Sparkles size={36} aria-hidden="true" />
    <h1>Your Journey Begins</h1>
    <p>Welcome, {name}. Your first Bible challenge is ready.</p>
    <div className={styles.actions}>
      <a className={styles.primary} href={destination ?? "/quiz?level=1"}>{destination ? "Continue to your destination" : "Play Level 1"} <ArrowRight size={18} /></a>
      <a href="/dashboard">Go to Home</a>
    </div>
  </section></main>;
}
