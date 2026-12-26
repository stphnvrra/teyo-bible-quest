import { randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';
import { serializeAttempt } from './serialize-attempt';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

type RpcClient = {
  rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export async function gameRpc(name: string, args: Record<string, unknown>) {
  const admin = createAdminSupabaseClient() as unknown as RpcClient;
  const response = await admin.rpc(name, args);
  if (response.error) throw new Error(response.error.message);
  return response.data;
}

export async function gameAction(userId: string, action: string, data: Record<string, unknown>) {
  return gameRpc('quest_action', { p_user_id: userId, p_action: action, p_data: data });
}

export async function findAttempt(userId: string, mode: string, level: number) {
  return await gameRpc('quest_find', { p_user_id: userId, p_mode: mode, p_level: level }) as string | null;
}

export async function resumeAttempt(userId: string, sessionId: string) {
  return serializeAttempt(await gameRpc('quest_resume', { p_user_id: userId, p_session_id: sessionId }));
}

export async function startAttempt(userId: string, data: Record<string, unknown>) {
  return serializeAttempt(await gameRpc('quest_start', { p_user_id: userId, p_data: data }));
}

export function gameError(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  const known: Record<string, [number, string]> = {
    STALE_ANSWER: [409, 'This answer was already saved in another tab. Reload to resume.'],
    UNAUTHORIZED: [401, 'Please log in to play.'],
    DAILY_COMPLETE: [409, 'You have already completed today’s challenge.'],
    RATE_LIMITED: [429, 'Please wait a moment before starting another game.'],
    ROUND_NOT_FOUND: [404, 'Game session not found.'],
    ROUND_FINISHED: [409, 'This game has already finished.'],
    ROUND_INCOMPLETE: [409, 'Finish all questions before completing the game.'],
    INVALID_QUESTION: [400, 'Question does not belong to this game.'],
    INVALID_OPTION: [400, 'Invalid answer.'],
    INVALID_PAIR: [400, 'Invalid pair.'],
    LEVEL_LOCKED: [403, 'Complete the previous level to unlock this level.'],
    INVALID_LEVEL: [400, 'Invalid quest level.'],
  };
  const entry = known[message.split('\n')[0]];
  if (entry) return NextResponse.json({ success: false, error: { code: message.split('\n')[0], message: entry[1] } }, { status: entry[0] });
  console.error('Game request failed:', message);
  return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: 'Unable to save or load this game. Please try again.' } }, { status: 500 });
}
