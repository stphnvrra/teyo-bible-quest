import { createHmac } from 'node:crypto';
import { createAdminSupabaseClient } from './server';
import { trustedClientAddress } from '../security/client-address';

export async function allowAuthAttempt(request: Request, action: 'login' | 'register' | 'username') {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('Missing server configuration');
  const address = trustedClientAddress(request);
  const bucket = createHmac('sha256', secret).update(action + ':' + address).digest('hex');
  const admin = createAdminSupabaseClient() as unknown as {
    rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: boolean | null; error: { message: string } | null }>;
  };
  const { data, error } = await admin.rpc('check_auth_attempt', { p_bucket: bucket, p_limit: action === 'register' ? 5 : 30 });
  if (error) throw new Error('Authentication rate limit unavailable');
  return data === true;
}
