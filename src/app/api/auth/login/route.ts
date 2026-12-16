import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = loginSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid login credentials',
          },
        },
        { status: 400 }
      );
    }

    const { username, password } = validation.data;
    const supabase = await createServerSupabaseClient();
    const adminSupabase = createAdminSupabaseClient();

    // Look up user by username using admin client (bypasses RLS before sign-in)
    const { data: profile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('id, email')
      .eq('username', username.toLowerCase())
      .single();

    // Generic error to prevent username enumeration
    if (profileError || !profile) {
      // Add a small delay to prevent timing attacks
      await new Promise(resolve => setTimeout(resolve, 100));
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password',
          },
        },
        { status: 401 }
      );
    }

    // Attempt sign in with the email from profile
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: profile.email || `${username.toLowerCase()}@biblequest.local`,
      password,
    });

    if (authError) {
      // Generic error to prevent username enumeration
      await new Promise(resolve => setTimeout(resolve, 100));
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password',
          },
        },
        { status: 401 }
      );
    }

    if (!authData.user || !authData.session) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'AUTH_ERROR',
            message: 'Authentication failed',
          },
        },
        { status: 401 }
      );
    }

    // Get updated profile
    const { data: updatedProfile } = await supabase
      .from('profiles')
      .select('id, username, display_name, email, avatar_url, created_at')
      .eq('id', authData.user.id)
      .single();

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: authData.user.id,
          username: updatedProfile?.username,
          displayName: updatedProfile?.display_name,
          email: updatedProfile?.email,
          avatarUrl: updatedProfile?.avatar_url,
        },
        session: authData.session,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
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