'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { BookOpen, Target, Trophy, Flame, Users, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';

const features = [
  {
    icon: BookOpen,
    title: '1,000+ Questions',
    description: 'Curated Bible questions across Old & New Testaments, characters, events, verses, and parables.',
    accent: 'text-cyan-500',
  },
  {
    icon: Target,
    title: 'Multiple Game Modes',
    description: 'Multiple choice, true/false, match pairs, and fill-in-the-blank — one question at a time.',
    accent: 'text-brand-purple',
  },
  {
    icon: Trophy,
    title: 'Earn XP & Levels',
    description: 'Answer questions, earn XP, level up, and unlock achievements as you grow.',
    accent: 'text-orange-600',
  },
  {
    icon: Flame,
    title: 'Keep Your Streak',
    description: 'Build a consistent habit of reading Scripture with daily goals and streak tracking.',
    accent: 'text-orange-600',
  },
  {
    icon: Users,
    title: 'Track Your Progress',
    description: 'See your accuracy, completed quizzes, and history — all in one place.',
    accent: 'text-green-600',
  },
  {
    icon: Sparkles,
    title: 'Made for Youth',
    description: 'Big buttons, clear feedback, and a friendly interface that works great on any phone.',
    accent: 'text-primary-hover',
  },
];

const stats = [
  { value: '1,000+', label: 'Questions' },
  { value: '4', label: 'Question Types' },
  { value: '20+', label: 'Achievements' },
  { value: '100%', label: 'Free to Play' },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Subtle brand-tinted background (static, no animated effects) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(255, 255, 255, 0.45), transparent), radial-gradient(ellipse 60% 50% at 90% 20%, rgba(69, 199, 232, 0.18), transparent)',
          }}
          aria-hidden="true"
        />

        <div className="relative page-container text-center pt-16 pb-20 sm:pt-24 sm:pb-28">
          {/* Brand wordmark */}
          <div className="animate-in mb-8">
            <span className="inline-flex items-center justify-center w-20 h-20 rounded-xl bg-brand-blue shadow-lg mb-6">
              <span className="teyo-wordmark text-brand-yellow text-3xl leading-none">TQ</span>
            </span>
            <h1 className="teyo-wordmark text-4xl sm:text-5xl lg:text-6xl">
              <span className="teyo-wordmark-teyo">TEYO</span>{' '}
              <span className="text-text-primary">Bible</span>{' '}
              <span className="teyo-wordmark-quest">Quest</span>
            </h1>
          </div>

          <p className="animate-in delay-1 text-lg sm:text-xl text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
            A fun way for church youth to learn the Bible. Play quizzes, match pairs,
            earn XP, and grow in your understanding of God&apos;s Word.
          </p>

          {/* CTAs */}
          <div className="animate-in delay-2 flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="xl" fullWidth className="group">
                Start Playing
                <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="xl" variant="secondary" fullWidth>
                Log In
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="animate-in delay-3 grid grid-cols-2 sm:grid-cols-4 gap-6 md:gap-8 max-w-3xl mx-auto">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="font-display text-3xl sm:text-4xl font-bold text-brand-blue mb-1">
                  {stat.value}
                </div>
                <div className="text-text-muted text-sm font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-24 bg-background-secondary border-y border-border">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-text-primary mb-3">
              Why TEYO Bible Quest?
            </h2>
            <p className="text-text-secondary text-lg max-w-2xl mx-auto">
              Scripture learning that feels like play — made for youth ministry.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => (
              <Card key={feature.title} variant="elevated" className="h-full">
                <CardContent className="p-6">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg bg-surface border border-border mb-4 ${feature.accent}`}>
                    <feature.icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-text-primary mb-2">{feature.title}</h3>
                  <p className="text-text-secondary leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 sm:py-24">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-text-primary mb-3">
              How It Works
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              { step: '1', title: 'Create an account', desc: 'Sign up with just a username — it only takes a minute.' },
              { step: '2', title: 'Play & learn', desc: 'Answer Bible questions and match pairs at your own pace.' },
              { step: '3', title: 'Grow every day', desc: 'Earn XP, keep your streak, and unlock achievements.' },
            ].map((item) => (
              <div key={item.step} className="text-center p-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary text-white font-display text-xl font-bold mb-4">
                  {item.step}
                </div>
                <h3 className="font-semibold text-text-primary text-lg mb-2">{item.title}</h3>
                <p className="text-text-secondary">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 sm:py-24 bg-background-secondary border-t border-border">
        <div className="page-container text-center">
          <div className="max-w-2xl mx-auto">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-text-primary mb-4">
              Ready to Begin Your Quest?
            </h2>
            <p className="text-text-secondary text-lg mb-8">
              Join your friends and grow in the Word through play.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/register" className="w-full sm:w-auto">
                <Button size="xl" fullWidth>
                  Create Free Account
                  <ArrowRight className="w-5 h-5 ml-2" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/login" className="w-full sm:w-auto">
                <Button size="xl" variant="outline" fullWidth>
                  Already have an account?
                </Button>
              </Link>
            </div>
            <p className="text-text-muted text-sm mt-6 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
              Free forever. No ads. Built for church youth.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-border">
        <div className="page-container flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="teyo-wordmark text-lg">
            <span className="teyo-wordmark-teyo">TEYO</span>{' '}
            <span className="text-text-primary">Bible</span>{' '}
            <span className="teyo-wordmark-quest">Quest</span>
          </span>
          <p className="text-text-muted text-sm text-center">
            Learn Scripture through play. Grow in faith through engagement.
          </p>
          <p className="text-text-muted text-sm">
            © 2026 TEYO Bible Quest
          </p>
        </div>
      </footer>
    </main>
  );
}