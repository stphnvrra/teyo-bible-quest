import { allowAuthAttempt } from '@/lib/supabase/auth-limit';
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { validatePassword, isValidUsername, isValidEmail } from '@/lib/utils';
import { isValidProfileImageDataUrl } from '@/lib/profile-avatar';

// Registration schema (username + password + optional compressed avatar)
const registerSchema = z.object({
  preferredDifficulty: z.enum(['easy','medium','hard']).default('easy'),
  favoriteTopic: z.enum(['Life of Jesus','Old Testament','Apostles','People and Events','Parables']).nullable().optional(),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  fullName: z.string().min(1, 'Full name is required').max(50),
  password: z.string().min(8),
  confirmPassword: z.string(),
  avatarUrl: z
    .string()
    .refine(isValidProfileImageDataUrl, 'Profile photo must be a JPEG, PNG or WebP under 1 MB')
    .optional()
    .nullable(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export async function POST(request: NextRequest) {
  try {
    if (!await allowAuthAttempt(request, 'register')) {
      return NextResponse.json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' } }, { status: 429 });
    }
    const body = await request.json();
    const validation = registerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid registration data',
            details: validation.error.flatten().fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const { username, fullName, password, avatarUrl } = validation.data;

    // Additional validation
    if (!isValidUsername(username)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_USERNAME',
            message: 'Username must be 3-20 characters, alphanumeric and underscore only',
          },
        },
        { status: 400 }
      );
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'WEAK_PASSWORD',
            message: 'Password does not meet requirements',
            details: passwordValidation.errors,
          },
        },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const adminSupabase = createAdminSupabaseClient();

    // Check if username already exists (without revealing existence)
    const { data: existingProfile } = await adminSupabase
      .from('profiles')
      .select('id')
      .eq('username', username.toLowerCase())
      .single();

    if (existingProfile) {
      // Generic error to prevent username enumeration
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'REGISTRATION_FAILED',
            message: 'Unable to create account. Please try a different username.',
          },
        },
        { status: 400 }
      );
    }

    // Create auth user with synthetic internal email (no email required from user)
    const authEmail = `${username.toLowerCase()}@biblequest.local`;

    const { data: authData, error: authError } = await adminSupabase.auth.admin.createUser({
      email: authEmail,
      password: password,
      email_confirm: true,
      user_metadata: {
        username: username.toLowerCase(),
      },
    });

    if (authError) {
      console.error('Auth creation error:', authError);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'AUTH_ERROR',
            message: 'Unable to create account. Please try a different username.',
          },
        },
        { status: 400 }
      );
    }

    if (!authData.user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'AUTH_ERROR',
            message: 'Failed to create account',
          },
        },
        { status: 500 }
      );
    }

    // Update profile created by on_auth_user_created trigger (upsert to be safe)
    const { error: profileError } = await adminSupabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        username: username.toLowerCase(),
        display_name: fullName.trim(),
        email: null,
        avatar_url: avatarUrl || null,
        is_admin: false,
        preferred_difficulty: validation.data.preferredDifficulty,
        favorite_topic: validation.data.favoriteTopic ?? null,
        onboarding_completed_at: new Date().toISOString(),
      }, { onConflict: 'id' });

    if (profileError) {
      console.error('Profile creation error:', profileError);
      // Try to clean up auth user
      await adminSupabase.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'PROFILE_ERROR',
            message: 'Failed to create profile',
          },
        },
        { status: 500 }
      );
    }

    // Sign in the user to establish session
    const { data: sessionData, error: signInError } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password: password,
    });

    if (signInError || !sessionData.session) {
      return NextResponse.json({ success: false, error: { code: 'SIGN_IN_REQUIRED', message: 'Account created. Please log in to continue.' } }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: authData.user.id,
          username: username.toLowerCase(),
          displayName: username,
          avatarUrl: avatarUrl || null,
        },
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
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
