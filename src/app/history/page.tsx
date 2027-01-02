'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { ComponentSkeleton } from '@/components/ui/Skeletons';
import { useStoredPreference } from '@/hooks/use-stored-preference';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/AuthProvider';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { CollectionHero } from '@/components/ui/CollectionHero';
import styles from '@/components/ui/collection-ui.module.css';
import { Clock3, History as HistoryIcon, CheckCircle2, CircleDashed, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { BibleEmblem as BookOpen, MatchingEmblem as Target, XpCoin } from '@/components/icons/game-icons';
import { formatRelativeTime } from '@/lib/utils';
import historyStyles from './history.module.css';

interface QuizSession {
  id: string;
  mode: string;
  topic?: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  xpEarned: number;
  startedAt: string;
  completedAt: string | null;
}

interface MatchingSession {
  id: string;
  score: number;
  pairsMatched: number;
  totalPairs: number;
  timeSeconds: number;
  xpEarned: number;
  startedAt: string;
  completedAt: string | null;
}

const HISTORY_TABS = ['quizzes', 'matching'] as const;
const HISTORY_MODES = ['all', 'quiz', 'daily_challenge', 'practice_mistakes'] as const;
const MODE_LABELS: Record<string, string> = {
  quiz: 'Bible Trivia', daily_challenge: 'Daily Challenge', practice_mistakes: 'Practice Mistakes',
};

export default function HistoryPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useStoredPreference('teyo-history-tab', 'quizzes', HISTORY_TABS);
  const [filterMode, setFilterMode] = useStoredPreference<string>('teyo-history-mode', 'all', HISTORY_MODES);
  const history = useQuery({
    queryKey: ['history', user?.id],
    enabled: !!user,
    queryFn: async ({ signal }) => {
      const [quizzesRes, matchingRes] = await Promise.all([
        fetchWithTimeout('/api/user/history?type=quiz&limit=100', { signal }),
        fetchWithTimeout('/api/user/history?type=matching&limit=100', { signal }),
      ]);
      const quizzesData = await quizzesRes.json();
      const matchingData = await matchingRes.json();
      if (!quizzesRes.ok || !matchingRes.ok || !quizzesData.success || !matchingData.success) throw new Error('History could not be loaded. Check your connection and try again.');
      const quizSessions: QuizSession[] = quizzesData.data.map((q: Record<string, unknown>) => ({
        id: q.id, mode: q.mode, topic: q.topic,
        score: q.score ?? 0, totalQuestions: q.total_questions ?? q.totalQuestions ?? 0,
        correctAnswers: q.correct_answers ?? q.correctAnswers ?? 0, xpEarned: q.xp_earned ?? q.xpEarned ?? 0,
        startedAt: q.started_at ?? q.startedAt, completedAt: q.completed_at ?? q.completedAt ?? null,
      } as unknown as QuizSession));
      const matchingSessions: MatchingSession[] = matchingData.data.map((m: Record<string, unknown>) => ({
        id: m.id, score: m.score ?? 0, pairsMatched: m.pairs_matched ?? m.pairsMatched ?? 0,
        totalPairs: m.total_pairs ?? m.totalPairs ?? 0, timeSeconds: m.time_seconds ?? m.timeSeconds ?? 0,
        xpEarned: m.xp_earned ?? m.xpEarned ?? 0, startedAt: m.started_at ?? m.startedAt,
        completedAt: m.completed_at ?? m.completedAt ?? null,
      } as unknown as MatchingSession));
      return { quizSessions, matchingSessions };
    },
  });
  const quizSessions = history.data?.quizSessions ?? [];
  const matchingSessions = history.data?.matchingSessions ?? [];
  const loading = history.isPending;
  const loadError = history.error?.message || '';

  const filteredQuizzes = quizSessions.filter(q =>
    filterMode === 'all' || q.mode === filterMode
  );
  const filteredMatching = matchingSessions;
  const sessions = activeTab === 'quizzes' ? filteredQuizzes : filteredMatching;
  return (
    <AppShell>
      <main className="page-container space-y-5" data-card-theme="history">
        <CollectionHero eyebrow="Player journal" title="History" description="Review your previous quests and see how your skills are growing." icon={HistoryIcon} />
        <div className={historyStyles.controls}>
          <div className={styles.tabs} aria-label="Session types">
            {([
              { id: 'quizzes', label: 'Quizzes', icon: BookOpen },
              { id: 'matching', label: 'Matching', icon: Target },
            ] as const).map(tab => (
              <button key={tab.id} type="button" aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)} className={styles.tab + ' ' + (activeTab === tab.id ? 'selected' : '')}
>
                <tab.icon size={18} aria-hidden="true" /> {tab.label}
              </button>
            ))}
          </div>
          {activeTab === 'quizzes' && <div className={historyStyles.filter}>
            <SlidersHorizontal size={18} aria-hidden="true" />
            <label className={historyStyles.filterLabel}>Game mode
              <span className={historyStyles.selectWrap}>
              <select value={filterMode} onChange={e => setFilterMode(e.target.value)}>
                <option value="all">All modes</option><option value="quiz">Quiz</option>
                <option value="daily_challenge">Daily challenge</option><option value="practice_mistakes">Practice mistakes</option>
              </select>
              <ChevronDown size={17} aria-hidden="true" />
              </span>
            </label>
          </div>}
        </div>
        {loading ? <ComponentSkeleton kind="history" message="Loading history…" /> :
          loadError && !history.data ? <section className={styles.empty} role="alert">
            <p>{loadError}</p><button className={styles.link} onClick={() => void history.refetch()}>Try again</button>
          </section> : sessions.length === 0 ? <section className={styles.empty}>
            <div className={styles.emptyIcon}><HistoryIcon size={26} /></div>
            <h2 className="font-display text-xl font-bold">No sessions to show</h2>
            <p className="text-text-secondary my-2">Try another filter or start a new game.</p>
            <Link className={styles.link} href={activeTab === 'quizzes' ? '/quiz' : '/matching'}>
              {activeTab === 'quizzes' ? <BookOpen size={18} /> : <Target size={18} />} Start playing
            </Link>
          </section> : <section className="grid gap-3" aria-label="Game sessions">
            {sessions.map(session => {
              const answered = 'correctAnswers' in session ? session.correctAnswers : session.pairsMatched;
              const total = 'correctAnswers' in session ? session.totalQuestions : session.totalPairs;
              const progress = total > 0 ? Math.min(100, Math.max(0, answered / total * 100)) : 0;
              return (
              <article key={session.id} className={historyStyles.record + ' ui-enter'}>
                <div className={styles.tile}>{activeTab === 'quizzes' ? <BookOpen size={22} /> : <Target size={22} />}</div>
                <div className={styles.historyBody}>
                  <div className={historyStyles.heading}>
                    <div><h3>{'mode' in session ? (MODE_LABELS[session.mode] ?? session.mode.replaceAll('_', ' ')) : 'Match Pairs'}</h3>
                    <p>{'correctAnswers' in session ? `${session.correctAnswers} of ${session.totalQuestions} correct` : `${session.pairsMatched} of ${session.totalPairs} pairs matched`}</p></div>
                    <span className={styles.historyStatus} data-complete={!!session.completedAt}>
                      {session.completedAt ? <CheckCircle2 size={16} aria-hidden="true" /> : <CircleDashed size={16} aria-hidden="true" />}
                      {session.completedAt ? 'Complete' : 'In progress'}
                    </span>
                  </div>
                  <div className={historyStyles.progressTrack} aria-hidden="true">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <div className={styles.recordMeta + ' mt-2'}>
                    <span className={styles.chip}><XpCoin size={13} /> +{session.xpEarned} XP</span>
                    {session.completedAt && <span className={historyStyles.score}>{session.score}% score</span>}
                    <span className="text-xs text-text-secondary flex items-center gap-1"><Clock3 size={13} /> {formatRelativeTime(session.completedAt || session.startedAt)}</span>
                  </div>
                  <details className={historyStyles.review}>
                    <summary>Review round <ChevronDown size={17} aria-hidden="true" /></summary>
                    <dl className={historyStyles.details}>
                      <div><dt>Started</dt><dd>{new Date(session.startedAt).toLocaleString()}</dd></div>
                      <div><dt>{'correctAnswers' in session ? 'Topic' : 'Time played'}</dt><dd>{'correctAnswers' in session ? session.topic || 'Bible questions' : `${session.timeSeconds}s`}</dd></div>
                      <div><dt>Status</dt><dd>{session.completedAt ? 'Completed' : 'In progress'}</dd></div>
                    </dl>
                  </details>
                </div>
              </article>
              );
            })}
          </section>}
      </main>
    </AppShell>
  );
}
