import Image from 'next/image';
import { Sparkles, Trophy } from 'lucide-react';
import { StepIllustration } from '@/components/landing/artwork';
import { LandingPlayerProvider } from '@/components/landing/player-context';
import { LandingActions, LandingFooter, LandingNavigation, LeaderboardLink, ModeLink } from '@/components/landing/navigation';
import { GameplayPreview, LandingMotion, ProgressionShowcase, ScriptureGallery } from '@/components/landing/showcases';
import styles from '@/components/landing/landing.module.css';

const modes = [
  { mode: 'quiz', title: 'Bible Trivia', image: 'trivia', number: '01', text: 'Test your biblical knowledge through questions, explanations, and progressive levels.' },
  { mode: 'matching', title: 'Match Pairs', image: 'matching', number: '02', text: 'Connect biblical people, places, and concepts through matching challenges.' },
  { mode: 'daily_challenge', title: 'Daily Challenge', image: 'daily', number: '03', text: 'Return each day for a fresh Scripture challenge.' },
] as const;

const steps = [
  { title: 'Create Your Player', text: 'Create an account and set up your player profile.' },
  { title: 'Play and Learn', text: 'Answer questions, match related concepts, and read the explanations.' },
  { title: 'Earn XP and Unlock Levels', text: 'Collect eligible XP and pass levels to unlock the next challenge.' },
];

export default function LandingPage() {
  return <LandingPlayerProvider>
    <div className={styles.page}>
      <a href="#main-content" className={styles.skip}>Skip to content</a>
      <LandingNavigation />
      <main id="main-content">
        <section className={styles.hero}>
          <Image src="/assets/landing/hero.webp" alt="" fill sizes="100vw" preload className={styles.heroImage} />
          <div className={styles.heroShade} />
          <div className={styles.heroInner}>
            <p className={styles.heroEyebrow}><span /> TEYO BIBLE QUEST</p>
            <h1>Discover the Bible<br />Through Play</h1>
            <p className={styles.heroDescription}>Explore biblical stories, challenge your knowledge, and unlock new levels through interactive Bible games.</p>
            <LandingActions />
          </div>
          <p className={styles.heroCaption} aria-hidden="true">An illustrated Bible adventure</p>
        </section>

        <div className={styles.content}>
          <GameplayPreview />
          <section id="modes" className={styles.modesSection} data-reveal>
            <div className={styles.sectionHeading}><p className={styles.eyebrow}>Game modes</p>
              <h2>Choose Your Adventure</h2><p>Discover different ways to explore Scripture.</p></div>
            <div className={styles.modeFeatures}>
              {modes.map(mode => <article key={mode.mode} className={styles.modeFeature}>
                <div className={styles.modeImage}><Image src={'/assets/landing/' + mode.image + '.webp'} alt="" fill sizes="(max-width: 760px) 100vw, 40vw" /></div>
                <div className={styles.modeCopy}><span className={styles.modeNumber}>Adventure {mode.number}</span>
                  <h3>{mode.title}</h3><p>{mode.text}</p><ModeLink mode={mode.mode} /></div>
              </article>)}
            </div>
          </section>
        </div>

        <div className={styles.storyBand}><div className={styles.content}><ScriptureGallery /></div></div>
        <div className={styles.content}>
          <ProgressionShowcase />
          <section id="how-to-play" className={styles.stepsSection} data-reveal>
            <div className={styles.sectionHeading}><p className={styles.eyebrow}>How to play</p><h2>Your Bible Adventure in 3 Steps</h2></div>
            <ol className={styles.steps}>
              {steps.map(({ title, text }, i) => <li key={title}>
                <div className={styles.stepMark}><StepIllustration step={i} /><span>{i + 1}</span></div>
                <h3>{title}</h3><p>{text}</p>
              </li>)}
            </ol>
          </section>
          <section className={styles.community} data-reveal>
            <div><p className={styles.eyebrow}>Community</p><h2>Join the Community Leaderboard</h2>
              <p>See how players progress through their Bible journeys. Rankings are available to signed-in players.</p>
              <LeaderboardLink />
            </div>
            <div className={styles.podium} aria-label="Illustrative leaderboard preview">
              <p>Example podium</p>
              <div className={styles.podiumRanks}>
                {[{ rank: 2, label: 'Silver' }, { rank: 1, label: 'Gold' }, { rank: 3, label: 'Bronze' }].map(({ rank, label }) =>
                  <div key={rank} className={styles['rank' + rank]}><span className={styles.medal}><Trophy size={22} aria-hidden="true" /></span>
                    <strong>#{rank}</strong><small>{label}</small></div>)}
              </div>
            </div>
          </section>
        </div>

        <section className={styles.closing}>
          <Image src="/assets/landing/closing.webp" alt="" fill sizes="100vw" className={styles.closingImage} />
          <div className={styles.closingShade} />
          <div className={styles.closingInner}><p className={styles.heroEyebrow}><Sparkles size={17} /> YOUR NEXT STEP</p>
            <h2>Ready to Begin Your Bible Quest?</h2>
            <p>Explore Scripture, earn XP, and grow through interactive Bible challenges.</p>
            <LandingActions variant="closing" />
          </div>
        </section>
      </main>
      <LandingFooter />
      <LandingMotion />
    </div>
  </LandingPlayerProvider>;
}
