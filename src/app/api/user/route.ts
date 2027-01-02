import { connection, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { xpForNextLevel } from '@/lib/utils';

export async function GET() {
  await connection();
  try {
    const user = await requireAuth();
    const supabase = await createServerSupabaseClient();

    // Get profile (auto-create if missing for an authenticated user)
    let { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, username, display_name, email, avatar_url, created_at')
      .eq('id', user.id)
      .single();

    if (profileError && profileError.code !== 'PGRST116') throw profileError;
    if (profileError || !profile) {
      const adminSupabase = createAdminSupabaseClient();
      const fallbackUsername =
        (user.user_metadata?.username as string | undefined) ||
        `player_${user.id.slice(0, 8)}`;

      await adminSupabase.from('profiles').upsert(
        {
          id: user.id,
          username: fallbackUsername.toLowerCase(),
          display_name: fallbackUsername,
          email: user.email || null,
          is_admin: false,
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );

      const retry = await adminSupabase
        .from('profiles')
        .select('id, username, display_name, email, avatar_url, created_at')
        .eq('id', user.id)
        .single();

      profile = retry.data;
      profileError = retry.error;
    }

    if (profileError || !profile) {
      return NextResponse.json(
        { success: false, error: { code: 'PROFILE_NOT_FOUND', message: 'Profile not found' } },
        { status: 404 }
      );
    }

    // Get user stats
    const { data: stats, error: statsError } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (statsError && statsError.code !== 'PGRST116') throw statsError;

    // Get recent quiz sessions
    const { data: recentSessions } = await supabase
      .from('quiz_sessions')
      .select('id, mode, topic, difficulty, score, total_questions, correct_answers, xp_earned, started_at, completed_at')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(10);

    // Get recent matching sessions
    const { data: recentMatching } = await supabase
      .from('matching_sessions')
      .select('id, score, pairs_matched, total_pairs, time_seconds, xp_earned, started_at, completed_at')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(5);

    // Get achievements
    const { data: achievements } = await supabase
      .from('user_achievements')
      .select('achievement_id, earned_at, achievements(*)')
      .eq('user_id', user.id)
      .order('earned_at', { ascending: false });

    // Get daily challenge completions
    const { data: dailyCompletions } = await supabase
      .from('daily_challenge_completions')
      .select('challenge_id, completed_at, score, xp_earned, daily_challenges(date)')
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false })
      .limit(30);

    // Calculate level progress
    const currentXp = stats?.total_xp || 0;
    const level = stats?.level || 1;
    const xpProgress = xpForNextLevel(currentXp);

    return NextResponse.json({
      success: true,
      data: {
        profile: {
          id: profile.id,
          username: profile.username,
          displayName: profile.display_name,
          avatarUrl: profile.avatar_url,
          createdAt: profile.created_at,
        },
        stats: stats ? {
          totalXp: stats.total_xp,
          level: stats.level,
          currentStreak: stats.current_streak,
          longestStreak: stats.longest_streak,
          lastActivityDate: stats.last_activity_date,
          totalQuizzes: stats.total_quizzes,
          totalCorrect: stats.total_correct,
          totalQuestions: stats.total_questions,
          accuracy: stats.total_questions > 0
            ? Math.round((stats.total_correct / stats.total_questions) * 100)
            : 0,
        } : {
          totalXp: 0,
          level: 1,
          currentStreak: 0,
          longestStreak: 0,
          lastActivityDate: null,
          totalQuizzes: 0,
          totalCorrect: 0,
          totalQuestions: 0,
          accuracy: 0,
        },
        levelProgress: {
          currentLevel: level,
          currentXp,
          xpForNextLevel: xpProgress.next,
          xpProgressInLevel: xpProgress.current,
          progressPercent: Math.round(xpProgress.progress * 100),
        },
        recentActivity: {
          quizzes: recentSessions || [],
          matching: recentMatching || [],
        },
        achievements: (achievements || []).map(a => ({
          id: a.achievement_id,
          name: a.achievements?.name,
          description: a.achievements?.description,
          icon: a.achievements?.icon,
          xpReward: a.achievements?.xp_reward,
          earnedAt: a.earned_at,
        })),
        dailyChallengeHistory: (dailyCompletions || []).map(d => ({
          date: d.daily_challenges?.date,
          score: d.score,
          xpEarned: d.xp_earned,
          completedAt: d.completed_at,
        })),
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }
    console.error('Get user error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred' } },
      { status: 500 }
    );
  }
}

// PATCH for updating profile
export { PATCH } from './profile/route';
