import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { validatePassword, isValidUsername, isValidEmail } from '@/lib/utils';

// Registration schema
const registerSchema = z.object({
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8),
  confirmPassword: z.string(),
  email: z.string().email().optional().or(z.literal('')),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export async function POST(request: NextRequest) {
  try {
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

    const { username, password, email } = validation.data;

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

    if (email && !isValidEmail(email)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_EMAIL',
            message: 'Invalid email format',
          },
        },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();

    // Check if username already exists (without revealing existence)
    const { data: existingProfile } = await supabase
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

    // Create auth user with email (or generate a placeholder)
    const authEmail = email || `${username.toLowerCase()}@biblequest.local`;

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: authEmail,
      password: password,
      email_confirm: !email, // Auto-confirm if no real email provided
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
            message: 'Failed to create account',
          },
        },
        { status: 500 }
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

    // Create profile (trigger should handle user_stats creation)
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        username: username.toLowerCase(),
        display_name: username,
        email: email || null,
        is_admin: false,
      });

    if (profileError) {
      console.error('Profile creation error:', profileError);
      // Try to clean up auth user
      await supabase.auth.admin.deleteUser(authData.user.id);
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

    if (signInError) {
      console.error('Sign in error:', signInError);
    }

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: authData.user.id,
          username: username.toLowerCase(),
          displayName: username,
          email: email || null,
        },
        session: sessionData.session,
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