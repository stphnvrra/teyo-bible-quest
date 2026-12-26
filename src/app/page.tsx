import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BookOpen, CalendarDays, Compass, Gamepad2, Layers3, Play, Sparkles, Trophy } from 'lucide-react';
import styles from './entry.module.css';

const modes = [
  { title: 'Scripture Quiz', text: 'Test your Bible knowledge with questions and instant feedback.', icon: BookOpen, route: '/quiz' },
  { title: 'Match Pairs', text: 'Connect related people, passages, and Bible concepts.', icon: Layers3, route: '/matching' },
  { title: 'Daily Challenge', text: 'Return each day for a fresh Scripture challenge.', icon: CalendarDays, route: '/daily' },
];

export default function LandingPage() {
  return (
    <main className={styles.page}>
      <header className={styles.nav}>
        <div className={`${styles.wrap} ${styles.navInner}`}>
          <Link href="/" className={styles.brand} aria-label="TEYO Bible Quest home">
            <Image src="/teyo-logo.png" alt="" width={42} height={42} />
            <span>TEYO Bible Quest</span>
          </Link>
          <nav className={styles.navLinks} aria-label="Public navigation">
            <a href="#modes">Game modes</a>
            <a href="#how-to-play">How to play</a>
            <Link href="/login?redirect=%2Fleaderboard">Leaderboard</Link>
          </nav>
          <div className={styles.actions}>
            <Link href="/login" className={styles.secondary}>Log in</Link>
            <Link href="/register" className={styles.primary}>Join quest</Link>
          </div>
        </div>
      </header>
      <div className={styles.wrap}>
        <section className={`${styles.hero} ${styles.landingHero} mt-5 sm:mt-8`}>
          <div className={styles.heroContent}>
            <p className={styles.kicker}><Sparkles size={16} aria-hidden="true" /> TEYO · EGF New Life</p>
            <h1 className={styles.heroTitle}>Explore Scripture. Level up your knowledge.</h1>
            <p className={styles.heroText}>Step into a Bible adventure with daily challenges, quizzes, achievements, and a community leaderboard.</p>
            <div className={styles.actions}>
              <Link href="/register" className={styles.primary}><Play size={18} fill="currentColor" aria-hidden="true" /> Start playing</Link>
              <Link href="/login" className={styles.secondary}>Log in <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
          <Image className={styles.heroArt} src="/assets/illustrations/scripture-reward.webp" alt="" width={380} height={250} priority />
        </section>
        <section id="modes" className={styles.section}>
          <p className={styles.kicker}><Gamepad2 size={17} aria-hidden="true" /> Explore</p>
          <h2 className={styles.sectionTitle}>Choose your game</h2>
          <p className={styles.muted}>Three ways to learn and grow through play.</p>
          <div className={`${styles.grid} mt-5`}>
            {modes.map(({ title, text, icon: Icon, route }) => (
              <Link key={route} href={`/login?redirect=${encodeURIComponent(route)}`} className={styles.card}>
                <span className={styles.icon}><Icon size={23} aria-hidden="true" /></span>
                <h3 className={styles.cardTitle}>{title}</h3>
                <p className={styles.muted}>{text}</p>
                <span className={styles.cardLink}>Sign in to play <ArrowRight size={16} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </section>
        <section id="how-to-play" className={styles.section}>
          <p className={styles.kicker}><Compass size={17} aria-hidden="true" /> Getting started</p>
          <h2 className={styles.sectionTitle}>How to play</h2>
          <div className={`${styles.steps} mt-5`}>
            {[
              ['01', 'Create a player', 'Choose your player name and set up your account.'],
              ['02', 'Play and learn', 'Answer questions, make matches, and earn XP.'],
              ['03', 'Track your progress', 'Unlock achievements and opt in to the leaderboard.'],
            ].map(([number, title, text]) => (
              <div key={number} className={styles.step}>
                <span className={styles.stepNumber}>{number}</span>
                <h3 className={styles.cardTitle}>{title}</h3>
                <p className={styles.muted}>{text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className={`${styles.panel} ${styles.ctaPanel} mb-8`}>
          <div><h2 className={styles.sectionTitle}>Ready for your first quest?</h2><p className={styles.muted}>Create a free player account to get started.</p></div>
          <Link href="/register" className={styles.primary}><Trophy size={18} aria-hidden="true" /> Join the quest</Link>
        </section>
      </div>
      <footer className={styles.footer}>
        <div className={styles.wrap}><span>TEYO Bible Quest · EGF New Life – Tiniwisan</span><Link href="/login">Log in</Link></div>
      </footer>
    </main>
  );
}
