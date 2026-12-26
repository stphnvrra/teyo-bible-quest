'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import styles from '../entry.module.css';
import { Eye, EyeOff, Play, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

function LoginForm() {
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
    <main className={styles.auth}>
      <div className={styles.authGrid}>
        <aside className={styles.authArt} aria-label="Bible adventure">
          <p className={styles.kicker}>TEYO Bible Quest</p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Your next Scripture quest</h2>
          <p className="text-sm leading-relaxed">Return to your progress, achievements, and daily challenges.</p>
        </aside>
      <div className={styles.authForm}>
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
            className={styles.authSubmit}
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
