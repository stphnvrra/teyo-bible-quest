// Show the most recently saved feedback before continuing the round.
export function resumeQuizIndex(questions: { id: string }[], answers: Record<string, unknown>): number {
  const firstUnanswered = questions.findIndex(question => !answers[question.id]);
  if (firstUnanswered < 0) return Math.max(0, questions.length - 1);
  if (firstUnanswered > 0 && answers[questions[firstUnanswered - 1].id]) return firstUnanswered - 1;
  return firstUnanswered;
}
