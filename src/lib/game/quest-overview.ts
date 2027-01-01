import { modeName, type QuestMode } from './levels';

export type QuestStatus = { mode: QuestMode; level: number; allCompleted: boolean; lastFailed: boolean; itemCount?: number; maxLevel?: number };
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
  if (status.maxLevel === 0) return { label: 'No levels available', href: null, attempt: undefined };
  const attempt = attempts.find(a => a.mode === status.mode && a.level === status.level);
  const label = attempt ? 'Resume' : status.allCompleted ? `Replay Level ${status.level}` : status.lastFailed
    ? `Retry Level ${status.level}` : status.level > 1 ? `Play Level ${status.level}` : 'Play Level 1';
  return { label, href: attemptHref(status.mode, status.level, attempt), attempt };
}

export function homeAction(overview: QuestOverview) {
  // Daily challenges have their own UTC schedule and entry point.
  // A completion should take the player to that mode's next step, even when
  // another mode still has an older, valid saved game.
  const completedAt = overview.lastCompletedAt ? Date.parse(overview.lastCompletedAt) : null;
  const attempt = overview.attempts.find(a => a.mode !== 'daily_challenge'
    && overview.modes.some(m => m.mode === a.mode && m.maxLevel !== 0 && m.level === a.level)
    && (completedAt === null || !Number.isFinite(completedAt) || Date.parse(a.updatedAt) > completedAt));
  if (attempt) return { label: 'Resume', href: attemptHref(attempt.mode, attempt.level, attempt),
    detail: `${modeName[attempt.mode]} · Level ${attempt.level} · ${attemptLabel(attempt)}`, attempt };
  const available = overview.modes.filter(m => m.maxLevel !== 0);
  const status = available.find(m => m.mode === (overview.lastCompletedMode ?? 'quiz'))
    ?? available.find(m => m.mode === 'quiz' || m.mode === 'matching');
  if (!status) return null;
  const label = status.allCompleted ? `Replay Level ${status.level}` : status.lastFailed ? `Retry Level ${status.level}`
    : status.level > 1 ? `Continue to Level ${status.level}` : 'Play Level 1';
  return { label, href: attemptHref(status.mode, status.level),
    detail: `${modeName[status.mode]} · ${status.allCompleted ? 'All levels completed' : `Level ${status.level}`}`, attempt: undefined };
}

/** Published level size, with the existing game defaults for older responses. */
export function levelItemCount(status: QuestStatus): number {
  return status.itemCount && status.itemCount > 0 ? status.itemCount : status.mode === 'matching' ? 6 : 10;
}
