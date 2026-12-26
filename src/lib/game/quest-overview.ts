import { modeName, type QuestMode } from './levels';

export type QuestStatus = { mode: QuestMode; level: number; allCompleted: boolean; lastFailed: boolean };
export type AttemptSummary = { sessionId: string; mode: QuestMode; level: number; answered: number; total: number; updatedAt: string };
export type QuestOverview = { modes: QuestStatus[]; attempts: AttemptSummary[]; lastCompletedMode: 'quiz' | 'matching' | null; lastCompletedAt?: string | null };

export function attemptHref(mode: QuestMode, level: number, attempt?: AttemptSummary) {
  const path = mode === 'matching' ? '/matching' : '/quiz';
  const params = new URLSearchParams({ level: String(level) });
  if (mode !== 'matching') params.set('mode', mode);
  if (attempt) params.set('attempt', attempt.sessionId);
  return `${path}?${params}`;
}

export function attemptLabel(attempt: AttemptSummary) {
  if (attempt.mode === 'matching') return `${attempt.answered}/${attempt.total} pairs matched`;
  return attempt.answered >= attempt.total ? 'Ready to finish' : `Question ${attempt.answered + 1}/${attempt.total}`;
}

export function modeAction(status: QuestStatus, attempts: AttemptSummary[]) {
  const attempt = attempts.find(a => a.mode === status.mode && a.level === status.level);
  const label = attempt ? 'Resume' : status.allCompleted ? 'Play Again' : status.lastFailed
    ? `Retry Level ${status.level}` : status.level > 1 ? 'Play Next Level' : 'Play Level 1';
  return { label, href: attemptHref(status.mode, status.level, attempt), attempt };
}

export function homeAction(overview: QuestOverview) {
  // Daily challenges have their own UTC schedule and entry point.
  // A completion should take the player to that mode's next step, even when
  // another mode still has an older, valid saved game.
  const completedAt = overview.lastCompletedAt ? Date.parse(overview.lastCompletedAt) : null;
  const attempt = overview.attempts.find(a => a.mode !== 'daily_challenge'
    && (completedAt === null || !Number.isFinite(completedAt) || Date.parse(a.updatedAt) > completedAt));
  if (attempt) return { label: 'Resume', href: attemptHref(attempt.mode, attempt.level, attempt),
    detail: `${modeName[attempt.mode]} · Level ${attempt.level} · ${attemptLabel(attempt)}`, attempt };
  const status = overview.modes.find(m => m.mode === (overview.lastCompletedMode ?? 'quiz'))
    ?? overview.modes.find(m => m.mode === 'quiz');
  if (!status) return null;
  const label = status.allCompleted ? 'Play Again' : status.lastFailed ? `Retry Level ${status.level}`
    : status.level > 1 ? `Continue to Level ${status.level}` : 'Play Level 1';
  return { label, href: attemptHref(status.mode, status.level),
    detail: `${modeName[status.mode]} · ${status.allCompleted ? 'All levels completed' : `Level ${status.level}`}`, attempt: undefined };
}
