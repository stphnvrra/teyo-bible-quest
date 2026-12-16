'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Award, Trophy, Sparkles, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatRelativeTime } from '@/lib/utils';

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string | null;
  xpReward: number;
  earnedAt: string;
}

/**
 * Achievements page — shows the player's real earned achievements
 * from the database. No fabricated or placeholder achievements.
 */
export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        const response = await fetch('/api/user');
        const result = await response.json();
        if (result.success) {
          setAchievements(result.data.achievements || []);
        }
      } catch (error) {
        console.error('Failed to fetch achievements:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAchievements();
  }, []);

  const totalXpEarned = achievements.reduce((sum, a) => sum + (a.xpReward || 0), 0);

  return (
    <AppShell>
      <main className="page-container">
        <div className="mb-4">
          <Link href="/dashboard">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <header className="mb-8">
          <h1 className="font-display text-3xl font-bold text-text-primary">Achievements</h1>
          <p className="text-text-secondary mt-1">Badges you&apos;ve earned on your journey</p>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary animate-spin" aria-label="Loading achievements" />
          </div>
        ) : achievements.length === 0 ? (
          <Card className="game-card rounded-2xl border-2 border-[#17264A] shadow-[0_5px_0_#17264A]">
            <CardContent className="p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-surface-elevated border border-border mb-6">
                <Award className="w-8 h-8 text-brand-cyan" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-bold text-text-primary mb-2">No achievements yet</h2>
              <p className="text-text-secondary max-w-md mx-auto">
                Play quizzes and match pairs to unlock your first badges. Every step of your
                journey through the Word counts!
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="game-card rounded-2xl border-2 border-[#17264A] shadow-[0_5px_0_#17264A] mb-8">
              <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-6">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-warning/15 border border-warning/40">
                  <Trophy className="w-7 h-7 text-warning" aria-hidden="true" />
                </div>
                <div className="text-center sm:text-left">
                  <p className="font-display text-2xl font-bold text-text-primary">
                    {achievements.length} achievement{achievements.length === 1 ? '' : 's'} unlocked
                  </p>
                  <p className="text-text-secondary flex items-center justify-center sm:justify-start gap-1.5 mt-1">
                    <Sparkles className="w-4 h-4 text-warning" aria-hidden="true" />
                    {totalXpEarned.toLocaleString()} bonus XP earned
                  </p>
                </div>
              </CardContent>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map((achievement, index) => (
                <Card key={achievement.id} className="game-card rounded-2xl border-2 border-[#17264A] shadow-[0_5px_0_#17264A] animate-in" style={{ animationDelay: `${Math.min(index * 0.05, 0.4)}s` }}>
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-warning/15 border border-warning/40 shrink-0">
                        <Trophy className="w-6 h-6 text-warning" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-semibold text-text-primary truncate">{achievement.name}</h3>
                          <Badge variant="success" size="sm">Unlocked</Badge>
                        </div>
                        <p className="text-text-secondary text-sm mt-1">{achievement.description}</p>
                        <p className="text-text-muted text-xs mt-2">
                          Earned {formatRelativeTime(achievement.earnedAt)} · +{achievement.xpReward} XP
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}