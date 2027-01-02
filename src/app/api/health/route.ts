import { connection } from 'next/server';
import { createHealthCheck } from '@/lib/health';

const check = createHealthCheck({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

export async function GET() {
  await connection();
  const healthy = await check();
  return Response.json({ status: healthy ? 'ok' : 'unavailable' }, {
    status: healthy ? 200 : 503,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
