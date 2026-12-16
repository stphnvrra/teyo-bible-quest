'use client';

import Link from 'next/link';
import Image from 'next/image';
import {
  Play,
  Trophy,
  Flame,
  Sparkles,
  BookOpen,
  Gamepad2,
  Award,
  ArrowRight,
  Zap,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

const GAME_MODES = [
  {
    title: 'Multiple Choice',
    subtitle: 'Test your Scripture knowledge',
    badge: '+10 XP',
    color: 'bg-[#2879D8]',
    icon: BookOpen,
  },
  {
    title: 'Connect Letters',
    subtitle: 'Spell Bible books & heroes',
    badge: 'Combo!',
    color: 'bg-[#9B75E8]',
    icon: Sparkles,
  },
  {
    title: 'Match Pairs',
    subtitle: 'Pair verses, people & events',
    badge: 'Timed',
    color: 'bg-[#FF922E]',
    icon: Gamepad2,
  },
  {
    title: 'Daily Challenge',
    subtitle: 'Keep your streak alive',
    badge: 'Bonus',
    color: 'bg-[#8AD927]',
    icon: Flame,
  },
];

const STEPS = [
  {
    step: '1',
    title: 'Create Your Player',
    desc: 'Sign up in seconds and pick your public display name.',
    color: 'bg-[#2879D8] text-white',
  },
  {
    step: '2',
    title: 'Play & Level Up',
    desc: 'Answer Bible questions, use power-ups, and earn XP & coins.',
    color: 'bg-[#FF922E] text-[#17264A]',
  },
  {
    step: '3',
    title: 'Climb the Ranks',
    desc: 'Unlock badges and compete on the live TEYO Leaderboard.',
    color: 'bg-[#8AD927] text-[#17264A]',
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#FFD43B] text-[#17264A] overflow-x-hidden">
      {/* Arcade Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b-2 border-[#E4C34C]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <Image
              src="/teyo-logo.png"
              alt="TEYO Bible Quest"
              width={38}
              height={38}
              className="w-9 h-9 rounded-xl object-contain transition-transform group-hover:scale-105"
            />
            <span className="font-display font-bold text-lg text-[#17264A] tracking-tight hidden sm:inline">
              TEYO BIBLE QUEST
            </span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-bold text-[#17264A]"
            aria-label="Public navigation"
          >
            <a href="#modes" className="hover:text-[#2879D8] transition-colors">
              Game Modes
            </a>
            <a href="#how-to-play" className="hover:text-[#2879D8] transition-colors">
              How to Play
            </a>
            <Link href="/login" className="hover:text-[#2879D8] transition-colors">
              Leaderboard
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/login">
              <Button variant="outline" size="sm">
                Log In
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="shadow-[0_3px_0_#1646A0] active:translate-y-0.5">
                Sign Up
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Arcade Hero Section */}
      <section className="relative max-w-6xl mx-auto px-4 pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Left: Title & Arcade CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border-2 border-[#17264A] px-3.5 py-1.5 shadow-[0_3px_0_#17264A]">
              <Zap className="w-4 h-4 text-[#FF922E] animate-pulse" aria-hidden="true" />
              <span className="font-display font-bold text-xs sm:text-sm text-[#17264A]">
                TEYO / EGF NEW LIFE – TINIWISAN
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#17264A] leading-[1.08] tracking-tight">
              PLAY. LEARN.{' '}
              <span className="inline-block text-[#2879D8] drop-shadow-[0_2px_0_#FFFFFF]">
                LEVEL UP
              </span>{' '}
              IN GOD&apos;S WORD!
            </h1>

            <p className="text-base sm:text-lg font-semibold text-[#43516B] max-w-xl mx-auto lg:mx-0">
              A colorful, arcade-style Bible quiz game built for church youth.
              Earn XP, collect coins, unlock badges, and climb the live TEYO Leaderboard!
            </p>

            {/* Primary Arcade Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Link href="/register" className="w-full sm:w-auto">
                <Button
                  size="xl"
                  fullWidth
                  className="bg-[#8AD927] hover:bg-[#77C21D] text-[#17264A] border-2 border-[#17264A] shadow-[0_5px_0_#17264A] active:translate-y-1 active:shadow-[0_2px_0_#17264A] transition-all font-display text-lg"
                >
                  <Play className="w-5 h-5 mr-2 fill-current" aria-hidden="true" />
                  START PLAYING
                </Button>
              </Link>
              <Link href="/login" className="w-full sm:w-auto">
                <Button
                  size="xl"
                  variant="secondary"
                  fullWidth
                  className="bg-white hover:bg-[#FFF9E8] text-[#17264A] border-2 border-[#17264A] shadow-[0_5px_0_#17264A] active:translate-y-1 active:shadow-[0_2px_0_#17264A] transition-all font-display text-lg"
                >
                  LOG IN
                  <ArrowRight className="w-5 h-5 ml-2" aria-hidden="true" />
                </Button>
              </Link>
            </div>

            {/* Quick Stats Pills */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <div className="flex items-center gap-1.5 rounded-xl bg-white/90 border border-[#E4C34C] px-3 py-1.5 text-xs font-bold">
                <Star className="w-4 h-4 text-[#FF922E] fill-[#FF922E]" aria-hidden="true" />
                <span>1,000+ Bible Questions</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-white/90 border border-[#E4C34C] px-3 py-1.5 text-xs font-bold">
                <Trophy className="w-4 h-4 text-[#2879D8]" aria-hidden="true" />
                <span>Live Global Leaderboard</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-white/90 border border-[#E4C34C] px-3 py-1.5 text-xs font-bold">
                <ShieldCheck className="w-4 h-4 text-[#8AD927]" aria-hidden="true" />
                <span>100% Free for Youth</span>
              </div>
            </div>
          </div>

          {/* Right: Animated Arcade Showcase Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl bg-white border-4 border-[#17264A] p-5 sm:p-6 shadow-[0_10px_0_#17264A]">
              {/* Floating Reward Badges */}
              <div className="absolute -top-5 -right-3 sm:-right-5 w-14 h-14 rounded-2xl bg-[#FFD43B] border-2 border-[#17264A] p-1.5 shadow-md animate-bounce">
                <Image
                  src="/assets/rewards/crown.jpg"
                  alt="Crown reward"
                  width={48}
                  height={48}
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pb-4 border-b-2 border-[#F0E4B8]">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#2879D8] text-white font-display font-bold flex items-center justify-center border-2 border-[#17264A]">
                    TQ
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm text-[#17264A]">
                      Bible Quest Arcade
                    </p>
                    <p className="text-xs font-semibold text-[#43516B]">
                      Level 1 • Genesis
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-[#FFF9E8] border-2 border-[#E4C34C] rounded-full px-2.5 py-1">
                  <Image
                    src="/assets/rewards/coin.jpg"
                    alt="Coins"
                    width={18}
                    height={18}
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span className="font-display font-bold text-xs text-[#17264A]">
                    +50 XP
                  </span>
                </div>
              </div>

              {/* Mascot & Open Bible */}
              <div className="my-5 flex items-center justify-center gap-4">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-[#FFF9E8] border-2 border-[#E4C34C] p-2 overflow-hidden transition-transform hover:scale-105">
                  <Image
                    src="/assets/brand/game-mascot.jpg"
                    alt="TEYO Mascot"
                    width={128}
                    height={128}
                    className="w-full h-full object-contain rounded-xl"
                    priority
                  />
                </div>
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-[#FFF9E8] border-2 border-[#E4C34C] p-2 overflow-hidden transition-transform hover:scale-105">
                  <Image
                    src="/assets/illustrations/open-bible.jpg"
                    alt="Open Bible"
                    width={128}
                    height={128}
                    className="w-full h-full object-contain rounded-xl"
                    priority
                  />
                </div>
              </div>

              {/* Sample Arcade Question Preview */}
              <div className="rounded-2xl bg-[#FFF9E8] border-2 border-[#E4C34C] p-3.5 space-y-2.5">
                <p className="font-display font-bold text-sm text-[#17264A] text-center">
                  &ldquo;In the beginning God created the heavens and the earth.&rdquo;
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#8AD927] border-2 border-[#17264A] py-2 text-center font-display font-bold text-xs text-[#17264A]">
                    GENESIS 1:1
                  </div>
                  <div className="rounded-xl bg-white border-2 border-[#E4C34C] py-2 text-center font-display font-bold text-xs text-[#43516B]">
                    PSALM 23:1
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Game Modes Section */}
      <section id="modes" className="bg-white border-y-2 border-[#E4C34C] py-14 sm:py-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#17264A]">
              ARCADE GAME MODES
            </h2>
            <p className="text-[#43516B] font-semibold mt-2">
              Multiple ways to play, learn Scripture, and earn rewards.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {GAME_MODES.map((mode) => (
              <div
                key={mode.title}
                className="rounded-2xl bg-[#FFF9E8] border-2 border-[#17264A] p-5 shadow-[0_4px_0_#17264A] hover:-translate-y-1 transition-transform"
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl ${mode.color} border-2 border-[#17264A] flex items-center justify-center text-white`}
                  >
                    <mode.icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <span className="rounded-full bg-[#FFD43B] border border-[#17264A] px-2.5 py-0.5 font-display font-bold text-xs text-[#17264A]">
                    {mode.badge}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#17264A]">
                  {mode.title}
                </h3>
                <p className="text-sm text-[#43516B] mt-1">{mode.subtitle}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How to Play */}
      <section id="how-to-play" className="max-w-6xl mx-auto px-4 py-14 sm:py-16">
        <div className="text-center mb-10">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#17264A]">
            HOW TO PLAY
          </h2>
          <p className="text-[#43516B] font-semibold mt-2">
            Start your Bible quest in three easy steps.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl bg-white border-2 border-[#17264A] p-6 shadow-[0_5px_0_#17264A] text-center"
            >
              <div
                className={`w-12 h-12 mx-auto rounded-full ${item.color} border-2 border-[#17264A] font-display font-bold text-xl flex items-center justify-center mb-4`}
              >
                {item.step}
              </div>
              <h3 className="font-display text-xl font-bold text-[#17264A]">
                {item.title}
              </h3>
              <p className="text-sm text-[#43516B] mt-2">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-4xl mx-auto px-4 pb-16">
        <div className="rounded-3xl bg-white border-4 border-[#17264A] p-6 sm:p-10 shadow-[0_8px_0_#17264A] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Image
              src="/assets/rewards/treasure-chest.jpg"
              alt="Treasure Chest"
              width={80}
              height={80}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-contain border-2 border-[#E4C34C] shrink-0"
            />
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#17264A]">
                READY TO START YOUR QUEST?
              </h2>
              <p className="text-sm sm:text-base text-[#43516B] mt-1">
                Sign in or create a free account to unlock quizzes, achievements, and the live leaderboard.
              </p>
            </div>
          </div>
          <Link href="/register" className="w-full md:w-auto shrink-0">
            <Button
              size="lg"
              fullWidth
              className="bg-[#2879D8] hover:bg-[#1F66BB] text-white border-2 border-[#17264A] shadow-[0_4px_0_#17264A] font-display"
            >
              <Award className="w-5 h-5 mr-2" aria-hidden="true" />
              JOIN NOW
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t-2 border-[#E4C34C] py-6">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-[#43516B]">
          <span>TEYO BIBLE QUEST • EGF NEW LIFE – TINIWISAN</span>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-[#17264A]">
              Log In
            </Link>
            <Link href="/register" className="hover:text-[#17264A]">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
