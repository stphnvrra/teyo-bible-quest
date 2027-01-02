import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient, requireAuth } from '@/lib/supabase/server';
import { validatePassword } from '@/lib/utils';
import { gameError } from '@/lib/game/server';
import { rejectCrossOriginMutation } from '@/lib/security/same-origin';
import { MAX_PROFILE_UPLOAD_DATA_URL, prepareStoredProfilePicture } from '@/lib/prepare-stored-profile-picture';

const updateSchema = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
  avatarUrl: z.string().min(1).max(MAX_PROFILE_UPLOAD_DATA_URL).nullable().optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(8).max(128).optional(),
}).strict().refine(d => !d.newPassword || !!d.currentPassword, 'Current password required');

function invalid(message: string, status = 400) {
  return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message } }, { status });
}

async function verifyPassword(email: string | undefined, password: string) {
  if (!email) return false;
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return !error && !!data.user && !!data.session;
}

export async function PATCH(request: NextRequest) {
  const rejected = rejectCrossOriginMutation(request);
  if (rejected) return rejected;
  try {
    const user = await requireAuth();
    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return invalid('Invalid profile data.');
    const { displayName, avatarUrl, currentPassword, newPassword } = parsed.data;
    let storedAvatar = avatarUrl;
    if (avatarUrl) {
      try {
        storedAvatar = await prepareStoredProfilePicture(avatarUrl);
      } catch {
        return invalid('Unable to process this picture. Choose a JPEG, PNG or WebP.');
      }
    }
    if (newPassword) {
      if (!validatePassword(newPassword).valid) return invalid('New password does not meet the requirements.');
      if (!currentPassword || !await verifyPassword(user.email, currentPassword)) return invalid('Current password is incorrect.', 401);
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return invalid('Unable to change password.');
    }
    const updates: { display_name?: string; avatar_url?: string | null } = {};
    if (displayName !== undefined) updates.display_name = displayName;
    if (storedAvatar !== undefined) updates.avatar_url = storedAvatar;
    if (Object.keys(updates).length) {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.from('profiles').update(updates).eq('id', user.id).select('id').single();
      if (error) throw new Error(error.message);
    }
    return NextResponse.json({ success: true, message: 'Profile updated successfully', ...(storedAvatar !== undefined ? { avatarUrl: storedAvatar } : {}) });
  } catch (error) { return gameError(error); }
}
