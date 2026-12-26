'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { User, Lock, Eye, EyeOff, Play, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get('redirect') || '';
  const redirectTo = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//') && !requestedRedirect.includes('\\')
    ? requestedRedirect : '/dashboard';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { queueMicrotask(() => setReady(true)); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Invalid username or password.');
      }

      window.location.assign(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log in.');
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FFD43B] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-3">
            <Image
              src="/teyo-logo.png"
              alt="TEYO Bible Quest"
              width={44}
              height={44}
              className="w-11 h-11 rounded-xl object-contain"
            />
            <span className="font-display font-bold text-2xl text-[#17264A]">
              TEYO BIBLE QUEST
            </span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17264A]">
            WELCOME BACK, PLAYER!
          </h1>
          <p className="text-sm font-semibold text-[#43516B] mt-1">
            Log in to continue your Bible quest
          </p>
        </div>

        {/* Arcade Login Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white border-4 border-[#17264A] p-6 sm:p-7 shadow-[0_8px_0_#17264A] space-y-5"
        >
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-[#F04455]/10 border-2 border-[#F04455] p-3 text-sm font-semibold text-[#17264A]"
            >
              <AlertCircle className="w-5 h-5 text-[#F04455] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="relative">
              <Input
                disabled={!ready || loading}
                label="Username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                autoFocus
                required
              />
            </div>

            <div className="relative">
              <Input
                disabled={!ready || loading}
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-9 text-[#43516B] hover:text-[#17264A]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            disabled={!ready || loading}
            className="bg-[#8AD927] hover:bg-[#77C21D] text-[#17264A] border-2 border-[#17264A] shadow-[0_4px_0_#17264A] active:translate-y-0.5 font-display text-base"
          >
            <Play className="w-4 h-4 mr-2 fill-current" aria-hidden="true" />
            {loading ? 'Logging in...' : 'START PLAYING'}
          </Button>

          <div className="pt-3 border-t border-[#F0E4B8] text-center text-sm text-[#43516B]">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-bold text-[#2879D8] hover:underline">
              Create an account
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FFD43B]" />}>
      <LoginForm />
    </Suspense>
  );
}
