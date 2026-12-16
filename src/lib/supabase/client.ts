/**
 * Bible Quest - Supabase Client (Browser)
 * 
 * Client-side Supabase client for use in Client Components.
 * Uses the anon key for public operations.
 */

'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/database';

let clientInstance: ReturnType<typeof createBrowserClient<Database>> | null = null;

/**
 * Get or create the Supabase browser client singleton
 */
export function getSupabaseClient() {
  if (clientInstance) return clientInstance;
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
  }
  
  clientInstance = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
  return clientInstance;
}

/**
 * Supabase client for direct use in client components
 * Note: This creates a new client each call; prefer getSupabaseClient() for singleton
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
  }
  
  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}