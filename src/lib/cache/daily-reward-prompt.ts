// Suppress repeat prompts during this app visit. A fresh page load checks again,
// even when the player's Supabase session is already saved.
const prompted = new Map<string, string>();

export function wasDailyRewardPrompted(userId: string, day: string) {
  return prompted.get(userId) === day;
}

export function markDailyRewardPrompted(userId: string, day: string) {
  prompted.set(userId, day);
}

export function clearDailyRewardPrompt(userId: string) {
  prompted.delete(userId);
}
