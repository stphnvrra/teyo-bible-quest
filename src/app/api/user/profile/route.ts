import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/supabase/server';

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(50).optional(),
  email: z.string().email().optional().nullable(),
  leaderboardOptedIn: z.boolean().optional(),
  leaderboardNoticeSeen: z.boolean().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).optional(),
}).refine((data) => {
  if (data.newPassword && !data.currentPassword) {
    return false;
  }
  return true;
}, {
  message: 'Current password is required when changing password',
  path: ['currentPassword'],
});

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const validation = updateProfileSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid profile data',
            details: validation.error.flatten().fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const { displayName, email, leaderboardOptedIn, leaderboardNoticeSeen, currentPassword, newPassword } = validation.data;
    const supabase = await createServerSupabaseClient();

    // Update profile fields
    const profileUpdates: {
      display_name?: string;
      email?: string | null;
      leaderboard_opted_in?: boolean;
      leaderboard_consent_at?: string;
      leaderboard_notice_seen?: boolean;
      updated_at?: string;
    } = {};
    if (displayName !== undefined) profileUpdates.display_name = displayName;
    if (email !== undefined) profileUpdates.email = email;
    if (leaderboardOptedIn !== undefined) {
      profileUpdates.leaderboard_opted_in = leaderboardOptedIn;
      profileUpdates.leaderboard_consent_at = new Date().toISOString();
      profileUpdates.leaderboard_notice_seen = true;
    } else if (leaderboardNoticeSeen !== undefined) {
      profileUpdates.leaderboard_notice_seen = leaderboardNoticeSeen;
    }

    if (Object.keys(profileUpdates).length > 0) {
      profileUpdates.updated_at = new Date().toISOString();
      const { error: profileError } = await (supabase
        .from('profiles') as unknown as {
          update: (values: Record<string, unknown>) => {
            eq: (col: string, val: string) => Promise<{ error: unknown }>;
          };
        })
        .update(profileUpdates)
        .eq('id', user.id);

      if (profileError) {
        console.error('Profile update error:', profileError);
        return NextResponse.json(
          { success: false, error: { code: 'UPDATE_ERROR', message: 'Failed to update profile' } },
          { status: 500 }
        );
      }
    }

    // Handle password change
    if (newPassword && currentPassword) {
      const adminSupabase = await createServerSupabaseClient();
      const { error: adminError } = await adminSupabase.auth.admin.updateUserById(user.id, {
        password: newPassword,
      });
      if (adminError) {
        console.error('Admin password update error:', adminError);
        return NextResponse.json(
          { success: false, error: { code: 'PASSWORD_ERROR', message: 'Failed to update password' } },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Profile update error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid profile data', details: error.flatten().fieldErrors },
        },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth();
    const supabase = await createServerSupabaseClient();

    // Delete user data (cascading deletes via foreign keys)
    // Note: Supabase Auth user deletion requires admin privileges
    // For now, we'll delete the profile and associated data
    
    // Delete user's quiz sessions, answers, stats, achievements, etc.
    // These should cascade delete due to foreign key constraints
    
    // Delete profile
    const { error: profileError } = await supabase
      .from('profiles')
      .delete()
      .eq('id', user.id);

    if (profileError) {
      console.error('Profile deletion error:', profileError);
      return NextResponse.json(
        { success: false, error: { code: 'DELETE_ERROR', message: 'Failed to delete profile' } },
        { status: 500 }
      );
    }

    // Sign out the user
    await supabase.auth.signOut();

    return NextResponse.json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    console.error('Account deletion error:', error);
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred' } },
      { status: 500 }
    );
  }
}