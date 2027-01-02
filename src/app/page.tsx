import { publicImage } from '@/lib/public-image';
import Image from 'next/image';
import { DailyRewardModal } from '@/components/game/DailyRewardModal';
import { Sparkles, UserRound, Compass } from 'lucide-react';
import { TrophyEmblem as Trophy } from '@/components/icons/game-icons';
import { StepIllustration } from '@/components/landing/artwork';
import { LandingPlayerProvider } from '@/components/landing/player-context';
import { LandingActions, LandingFooter, LandingNavigation, LeaderboardLink, ModeLink } from '@/components/landing/navigation';
import { GameplayPreview, LandingMotion, MatchingPreview, ProgressionShowcase, ScriptureGallery } from '@/components/landing/showcases';
import styles from '@/components/landing/landing.module.css';

const modes = [
  { mode: 'quiz', title: 'Bible Trivia', image: 'trivia', number: '01', text: 'Multiple choice and true or false.' },
  { mode: 'matching', title: 'Match Pairs', image: 'matching', number: '02', text: 'Connect related Bible concepts.' },
  { mode: 'daily_challenge', title: 'Daily Challenge', image: 'daily', number: '03', text: 'Ten questions from Scripture.' },
] as const;

const steps = [
  { title: 'Create Your Player', text: 'Create an account and set up your player profile.' },
  { title: 'Play and Learn', text: 'Answer questions, match related concepts, and read the explanations.' },
  { title: 'Earn XP and Unlock Levels', text: 'Collect eligible XP and pass levels to unlock the next challenge.' },
];

export default function LandingPage() {
  return <LandingPlayerProvider>
    <DailyRewardModal />
    <div className={styles.page} data-quest-landing>
      {/* Without hydration the streamed landing page stays behind the route skeleton. */}
      <noscript><style>{`
        @layer base { div[hidden]:has(> [data-quest-landing]) { display: block !important; } }
        main:has([data-full-page-loading]):has(~ div[hidden] > [data-quest-landing]) { display: none; }
      `}</style></noscript>
      <a href="#main-content" className={styles.skip}>Skip to content</a>
      <LandingNavigation />
      <main id="main-content">
        <section className={styles.hero}>
          <Image src={publicImage("/assets/landing/bible-quest-hero.webp")} alt="" fill sizes="(min-width: 1920px) 1920px, 100vw" preload className={styles.heroImage} />
          <div className={styles.heroShade} />
          <div className={styles.heroInner}>
            <p className={styles.heroEyebrow}><Compass size={22} aria-hidden="true" /> TEYO Bible Quest</p>
            <h1>Begin Your<br /><span>Bible Quest</span></h1>
            <p className={styles.heroDescription}>Play Bible challenges, earn XP and unlock levels.</p>
            <LandingActions />
          </div>
        </section>

        <div className={styles.content}>
          <section id="modes" className={styles.modesSection} data-reveal>
            <div className={styles.sectionHeading}>
              <h2>Choose Your Adventure</h2></div>
            <div className={styles.modeFeatures}>
              {modes.map(mode => <article key={mode.mode} className={styles.modeFeature}>
                <div className={styles.modeImage}>
                  <Image src={publicImage('/assets/landing/' + mode.image + '.webp')} alt="" fill sizes="(max-width: 760px) 100vw, 40vw" />
                  {mode.mode === 'matching' && <MatchingPreview />}
                </div>
                <div className={styles.modeCopy}>
                  <h3>{mode.title}</h3><p>{mode.text}</p>

                  <ModeLink mode={mode.mode} /></div>
              </article>)}
            </div>
          </section>
        </div>
        <div className={styles.parchment}>
          <div className={styles.content}><GameplayPreview /></div>
        </div>

        <div className={styles.storyBand}><div className={styles.content}><ScriptureGallery /></div></div>
        <div className={styles.content}>
          <ProgressionShowcase />
          <section id="how-to-play" className={styles.stepsSection} data-reveal>
            <div className={styles.sectionHeading}><h2>Your Quest in 3 Steps</h2></div>
            <ol className={styles.steps}>
              {steps.map(({ title, text }, i) => <li key={title}>
                <div className={styles.stepMark}><StepIllustration step={i} /><span>{i + 1}</span></div>
                <h3>{title}</h3><p>{text}</p>
              </li>)}
            </ol>
          </section>
        </div>
        <div className={styles.court}>
          <Image src={publicImage("/assets/illustrations/quest-world.webp")} alt="" fill sizes="100vw" />
          <section id="community" className={styles.community} data-reveal>
            <div><h2>Community Leaderboard</h2>
              <p>See how players progress through their Bible journeys. Rankings are available to signed-in players.</p>
              <LeaderboardLink />
            </div>
            <div className={styles.podium} aria-label="Illustrative leaderboard preview">
              <p>Illustrative podium</p>
              <div className={styles.podiumRanks}>
                {[{ rank: 2, label: 'Silver' }, { rank: 1, label: 'Gold' }, { rank: 3, label: 'Bronze' }].map(({ rank, label }) =>
                  <div key={rank} className={styles['rank' + rank]}><span className={styles.medal}>{rank === 1 ? <Trophy size={38} aria-hidden="true" /> : <UserRound size={28} aria-hidden="true" />}</span>
                    <svg className={styles.laurel} viewBox="0 0 120 74" aria-hidden="true">
                      {[0,1].map(side => <g key={side} transform={side ? 'translate(120 0) scale(-1 1)' : undefined}>
                        <path d="M45 70Q8 60 11 15" fill="none" stroke="currentColor" strokeWidth="2"/>
                        {[0,1,2,3,4].map(i => <path key={i} transform={`rotate(${-i*15} 60 22)`} fill="currentColor" d="M11 25Q1 20 4 8Q13 15 11 25M12 25Q12 14 21 10Q21 19 12 25"/>)}
                      </g>)}
                    </svg><strong>#{rank}</strong><small>{label}</small></div>)}
              </div>
            </div>
          </section>
        </div>

        <section className={styles.closing}>
          <Image src={publicImage("/assets/landing/closing.webp")} alt="" fill sizes="(min-width: 1920px) 1920px, 100vw" className={styles.closingImage} />
          <div className={styles.closingShade} />
          <div className={styles.closingInner}><p className={styles.heroEyebrow}><Sparkles size={17} /> YOUR NEXT STEP</p>
            <h2>Ready to Begin Your Bible Quest?</h2>
            <p>Explore Scripture, complete challenges, and unlock your next level.</p>
            <LandingActions variant="closing" />
          </div>
        </section>
      </main>
      <LandingFooter />
      <LandingMotion />
    </div>
  </LandingPlayerProvider>;
}
