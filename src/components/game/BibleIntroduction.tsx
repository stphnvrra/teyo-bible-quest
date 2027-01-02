'use client';

import { publicImage } from '@/lib/public-image';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Compass, Sparkles, Map, BookMarked, LogIn, House, Check } from 'lucide-react';
import { BibleEmblem } from '@/components/icons/game-icons';
import styles from './introduction.module.css';

export const BIBLE_TOPICS = ['Life of Jesus', 'Old Testament', 'Apostles', 'People and Events', 'Parables'] as const;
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
  const heading = useRef<HTMLHeadingElement>(null);
  const titles = ['Begin Your Bible Journey', 'Discover the Stories of the Bible', 'Walk Through the Life of Jesus'];
  const guidance = [
    'Let’s explore how Bible Quest works before you create your player.',
    'Choose a topic below to preview the stories that interest you.',
    'Use the arrows to explore these moments from the Gospels.',
  ];
  const steps = ['Welcome', 'Topics', 'Stories'];
  const StepIcon = [Compass, BookMarked, Map][step];
  function goToStep(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  return <main className={styles.intro}>
    <section className={styles.card} aria-label="Bible journey introduction">
      <div className={styles.art}>
        <div className={styles.halo} aria-hidden="true" />
        <div className={styles.guideImage}>
          <Image src={publicImage("/assets/illustrations/jesus-guide.webp")} alt="" fill sizes="(max-width: 760px) 130px, 300px" className={styles.image} priority />
        </div>
        <div className={styles.guideMessage} key={step}>
          <span><Sparkles size={15} aria-hidden="true" /> Bible guide</span>
          <p>{guidance[step]}</p>
        </div>
      </div>
      <div className={styles.content}>
        <div className={styles.stepHeader}>
          <p className={styles.kicker}><StepIcon size={16} aria-hidden="true" /> Step {step + 1} of 3</p>
        <div className={styles.progress} aria-label={`Introduction step ${step + 1} of 3`}>
          {steps.map((name, n) => <span key={name} className={n <= step ? styles.active : ''} aria-current={n === step ? 'step' : undefined}>{name}</span>)}
        </div>
        </div>
        <h1 ref={heading} tabIndex={-1}>{titles[step]}</h1>
        {step === 0 && <p>Explore Scripture, discover biblical stories, and grow in knowledge through interactive challenges.</p>}
        {step === 1 && <div>
          <p>Choose a topic to preview the stories you can explore.</p>
          <div className={styles.topics}>{BIBLE_TOPICS.map((name, i) => <button key={name} type="button" aria-pressed={topic === i} onClick={() => setTopic(i)}>{name}</button>)}</div>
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
          {step > 0 && <button type="button" onClick={() => goToStep(step - 1)}><ArrowLeft size={18} /> Back</button>}
          <button type="button" className={styles.primary} onClick={() => step === 2 ? onStart() : goToStep(step + 1)}>
            {step === 0 ? 'Start Journey' : step === 1 ? 'Continue' : 'Create Profile'} <ArrowRight size={18} />
          </button>
        </div>
        {step === 0 ? (
          <div className={styles.loginOption}>
            <span>Already have an account?</span>
            <Link href={loginHref}><LogIn size={18} aria-hidden="true" /> Log in</Link>
          </div>
        ) : null}
      </div>
    </section>
  </main>;
}

export function JourneyWelcome({ name, destination }: { name: string; destination?: string }) {
  return <main className={styles.intro}><section className={styles.welcome} aria-labelledby="welcome-title">
    <div className={styles.welcomeArt} aria-hidden="true">
      <div className={styles.welcomeMedallion}><BibleEmblem className={styles.welcomeBook} /></div>
    </div>
    <div className={styles.welcomeBody}>
      <p className={styles.welcomeBadge}><Check size={16} aria-hidden="true" /> Player ready</p>
      <h1 id="welcome-title">Your Journey Begins</h1>
      <p className={styles.welcomeMessage}>Welcome, <strong>{name}</strong>. {destination ? 'Your next stop is ready.' : 'Your first Bible challenge is ready.'}</p>
      <div className={styles.welcomeActions}>
        <Link className={styles.welcomePrimary} href={destination ?? '/quiz?level=1'} prefetch={false}>{destination ? 'Continue to your destination' : 'Play Level 1'} <ArrowRight size={18} aria-hidden="true" /></Link>
        <Link className={styles.welcomeHome} href="/dashboard"><House size={18} aria-hidden="true" /> Go to Home</Link>
      </div>
    </div>
  </section></main>;
}
