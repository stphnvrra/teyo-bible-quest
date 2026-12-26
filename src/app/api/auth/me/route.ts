import { connection, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  await connection();
  try {
    const supabase = await createServerSupabaseClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Not authenticated',
          },
        },
        { status: 401 }
      );
    }

    // Get profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, username, display_name, email, avatar_url, created_at, is_admin')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'PROFILE_NOT_FOUND',
            message: 'User profile not found',
          },
        },
        { status: 404 }
      );
    }

    // Get user stats
    const { data: stats } = await supabase
      .from('user_stats')
      .select('total_xp, level, current_streak, longest_streak, total_quizzes, total_correct, total_questions')
      .eq('user_id', user.id)
      .single();

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: profile.id,
          username: profile.username,
          displayName: profile.display_name,
          avatarUrl: profile.avatar_url,
          isAdmin: profile.is_admin,
          createdAt: profile.created_at,
        },
        stats: stats ? {
          totalXp: stats.total_xp,
          level: stats.level,
          currentStreak: stats.current_streak,
          longestStreak: stats.longest_streak,
          totalQuizzes: stats.total_quizzes,
          totalCorrect: stats.total_correct,
          totalQuestions: stats.total_questions,
        } : null,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'An unexpected error occurred',
        },
      },
      { status: 500 }
    );
  }
}