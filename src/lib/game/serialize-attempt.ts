// Private round payloads contain answer keys. Return only fields needed by the game.
type PrivateQuestion = {
  id: string; type: string; question_text: string;
  options?: { id: string; text: string }[] | null; fill_blank_options?: string[] | null;
};
type Pair = { leftId: string; rightId: string; left: string; right: string };
type Feedback = {
  isCorrect: boolean; correctAnswerId: string | number; explanation: string;
  scriptureReference: string; translation?: string;
};
type Round = {
  sessionId: string; mode: string; level: number; kind: 'quiz' | 'matching'; totalXp: number; heartsRemaining?: number;
  payload: (PrivateQuestion | Pair)[]; progress: Record<string, Feedback | string>;
  selections: Record<string, string>; boardOrder: string[] | null;
};

export function serializeAttempt(raw: unknown) {
  const r = raw as Round;
  if (!r || !Number.isSafeInteger(r.level) || r.level < 1 || r.level > 2147483647) {
    throw new Error('INVALID_LEVEL');
  }
  const base = { kind: r.kind, sessionId: r.sessionId, mode: r.mode, level: r.level, totalXp: r.totalXp };
  if (r.kind === 'matching') {
    const pairs = r.payload as Pair[];
    const right = new Map(pairs.map(p => [p.rightId, p.right]));
    const order = r.boardOrder ?? pairs.map(p => p.rightId).sort();
    return { ...base, heartsRemaining: r.heartsRemaining ?? 5, session: { totalPairs: pairs.length },
      leftItems: pairs.map(p => ({ id: p.leftId, text: p.left })),
      rightItems: order.map(id => ({ id, text: right.get(id) ?? '' })),
      matches: r.progress as Record<string, string> };
  }
  const questions = (r.payload as PrivateQuestion[]).map(q => ({
    id: q.id, type: q.type, question: q.question_text,
    options: q.options?.map(o => ({ id: o.id, text: o.text })),
    fillBlankOptions: q.fill_blank_options ?? undefined,
  }));
  const savedAnswers: Record<string, { selected: string; feedback: Feedback & { xpEarned: number; totalXp: number } }> = {};
  for (const q of questions) {
    const feedback = r.progress[q.id];
    const selected = r.selections[q.id];
    if (feedback && typeof feedback === 'object' && selected !== undefined) {
      // Explicitly select the player-facing fields even if the stored record
      // gains additional server-only metadata in a future migration.
      savedAnswers[q.id] = { selected, feedback: {
        isCorrect: feedback.isCorrect,
        correctAnswerId: feedback.correctAnswerId,
        explanation: feedback.explanation,
        scriptureReference: feedback.scriptureReference,
        ...(feedback.translation ? { translation: feedback.translation } : {}),
        xpEarned: 0,
        totalXp: r.totalXp,
      } };
    }
  }
  return { ...base, questions, totalQuestions: questions.length, savedAnswers };
}
