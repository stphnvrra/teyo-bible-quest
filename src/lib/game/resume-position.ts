// Restore feedback only when the player has not advanced past it in this tab.
export function resumeQuizIndex(questions: { id: string }[], answers: Record<string, unknown>, pendingQuestionId?: string | null): number {
  const firstUnanswered = questions.findIndex(question => !answers[question.id]);
  if (firstUnanswered < 0) return Math.max(0, questions.length - 1);
  const pendingIndex = questions.findIndex(question => question.id === pendingQuestionId);
  if (pendingIndex >= 0 && pendingIndex < firstUnanswered && answers[questions[pendingIndex].id]) return pendingIndex;
  return firstUnanswered;
}

const key = (sessionId: string) => `quest:pending-feedback:${sessionId}`;

export function pendingFeedback(sessionId: string): string | null {
  try { return window.sessionStorage.getItem(key(sessionId)); } catch { return null; }
}

export function rememberFeedback(sessionId: string, questionId: string) {
  try { window.sessionStorage.setItem(key(sessionId), questionId); } catch { /* Storage may be unavailable. */ }
}

export function clearFeedback(sessionId: string) {
  try { window.sessionStorage.removeItem(key(sessionId)); } catch { /* Storage may be unavailable. */ }
}
