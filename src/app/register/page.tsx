'use client';

import { useState, useRef, useEffect } from 'react';
import { authHref, safeReturnPath } from '@/lib/auth/return-path';
import Link from 'next/link';
import Image from 'next/image';
import styles from '../entry.module.css';
import {
  User,
  Lock,
  Camera,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  AlertCircle,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn, isValidUsername, validatePassword } from '@/lib/utils';
import { BibleIntroduction, JourneyWelcome, BIBLE_TOPICS } from '@/components/game/BibleIntroduction';

const MAX_BYTES = 1024 * 1024; // 1 MB

/**
 * Compresses an image file using HTML5 Canvas to < 1 MB while keeping it sharp (max 512x512).
 */
async function compressProfileImage(file: File): Promise<{ dataUrl: string; sizeBytes: number }> {
  const imageBitmap = await createImageBitmap(file);
  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(imageBitmap.width, imageBitmap.height));
  const targetWidth = Math.max(1, Math.round(imageBitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(imageBitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  let quality = 0.9;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);

  // Reduce quality step-by-step only if still >= 1 MB
  while (dataUrl.length * 0.75 >= MAX_BYTES && quality > 0.4) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  return {
    dataUrl,
    sizeBytes: Math.round(dataUrl.length * 0.75),
  };
}

export default function RegisterPage() {
  const [destination, setDestination] = useState<string | null>(null);
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('redirect');
    if (requested) queueMicrotask(() => setDestination(safeReturnPath(requested)));
  }, []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [intro, setIntro] = useState(true);
  const [welcome, setWelcome] = useState(false);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [favoriteTopic, setFavoriteTopic] = useState('');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarSizeKb, setAvatarSizeKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const usernameValid = isValidUsername(username);
  const passwordCheck = validatePassword(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleNextStep1 = () => {
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!usernameValid) {
      setError('Username must be 3–20 characters (letters, numbers, and underscores only).');
      return;
    }
    setStep(2);
  };

  const handleNextStep2 = () => {
    setError(null);
    if (!passwordCheck.valid) {
      setError(passwordCheck.errors[0] || 'Please choose a stronger password.');
      return;
    }
    if (!passwordsMatch) {
      setError('Passwords do not match.');
      return;
    }
    setStep(3);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const { dataUrl, sizeBytes } = await compressProfileImage(file);
      setAvatarUrl(dataUrl);
      setAvatarSizeKb(Math.max(1, Math.round(sizeBytes / 1024)));
    } catch {
      setError('Could not process that image. Please try another photo.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) { handleNextStep1(); return; }
    if (step === 2) { handleNextStep2(); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          password,
          confirmPassword,
          avatarUrl,
          preferredDifficulty: difficulty,
          favoriteTopic: favoriteTopic || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Unable to create account.');
      }
      setPassword('');
      setConfirmPassword('');
      setWelcome(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  if (welcome) return <JourneyWelcome name={fullName.trim()} destination={destination ?? undefined} />;
  if (intro) return <BibleIntroduction onStart={() => setIntro(false)} loginHref={destination ? authHref('/login', destination) : '/login'} />;

  return (
    <main className={styles.auth}>
      <div className={styles.authGrid}>
        <aside className={styles.authArt} aria-label="Bible adventure">
          <p className={styles.kicker}>TEYO Bible Quest</p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Begin your Bible adventure</h2>
          <p className="text-sm leading-relaxed">Create your player profile and discover new ways to learn.</p>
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
            JOIN THE QUEST!
          </h1>
          <p className="text-sm font-semibold text-[#43516B] mt-1">
            Step {step} of 3 — {step === 1 ? 'Pick your username' : step === 2 ? 'Secure your account' : 'Add your profile photo'}
          </p>
        </div>

        {/* Wizard Progress Bar */}
        <div className="flex items-center justify-center gap-2 mb-5" role="progressbar" aria-label="Registration progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}>
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={cn(
                'h-2.5 rounded-full transition-all duration-300 border border-[#17264A]',
                s === step
                  ? 'w-12 bg-[#2879D8]'
                  : s < step
                    ? 'w-8 bg-[#8AD927]'
                    : 'w-8 bg-white'
              )}
            />
          ))}
        </div>

        {/* Wizard Card */}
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

          {/* STEP 1: USERNAME */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#2879D8]/10 text-[#2879D8] flex items-center justify-center shrink-0">
                  <User className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#17264A]">
                    Choose a Unique Username
                  </h2>
                  <p className="text-xs text-[#43516B]">
                    3–20 characters: letters, numbers, and underscores only.
                  </p>
                </div>
              </div>

              <Input
                label="Full Name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. David Cruz"
                autoComplete="name"
                required
              />

              <Input
                label="Username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. david_quest"
                autoComplete="username"
                required
              />

              <label className="block text-sm font-semibold">Preferred learning difficulty
                <select className="block w-full rounded-xl border p-3 mt-1" value={difficulty} onChange={e => setDifficulty(e.target.value as typeof difficulty)}>
                  <option value="easy">Foundational</option><option value="medium">Intermediate</option><option value="hard">Challenging</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">Favorite Bible topic (optional)
                <select className="block w-full rounded-xl border p-3 mt-1" value={favoriteTopic} onChange={e => setFavoriteTopic(e.target.value)}>
                  <option value="">No preference</option>{BIBLE_TOPICS.map(t => <option key={t}>{t}</option>)}
                </select>
              </label>
              <Button type="button" variant="outline" onClick={() => setIntro(true)}>Back to introduction</Button>
              <Button
                type="button"
                onClick={handleNextStep1}
                fullWidth
                size="lg"
                className={styles.authSubmit}
              >
                Continue
                <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
              </Button>
            </div>
          )}

          {/* STEP 2: PASSWORD */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FF922E]/15 text-[#FF922E] flex items-center justify-center shrink-0">
                  <Lock className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#17264A]">
                    Create Your Password
                  </h2>
                  <p className="text-xs text-[#43516B]">
                    At least 8 characters.
                  </p>
                </div>
              </div>

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="new-password"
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

              <div className="relative">
                <Input
                  label="Confirm Password"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-9 text-[#43516B] hover:text-[#17264A]"
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setStep(1);
                  }}
                  className="shrink-0"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={handleNextStep2}
                  fullWidth
                  size="lg"
                  className={styles.authSubmit}
                >
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: PROFILE PHOTO & FINISH */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#8AD927]/20 text-[#17264A] flex items-center justify-center shrink-0">
                  <Camera className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#17264A]">
                    Upload Profile Photo
                  </h2>
                  <p className="text-xs text-[#43516B]">
                    Optional — automatically compressed under 1 MB while staying clear.
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center gap-3">
                <div className="relative w-28 h-28 rounded-full border-4 border-[#17264A] bg-[#FFF9E8] flex items-center justify-center overflow-hidden shadow-sm">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-12 h-12 text-[#69758B]" aria-hidden="true" />
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Upload profile photo"
                />

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={compressing}
                  >
                    <Upload className="w-4 h-4 mr-1.5" aria-hidden="true" />
                    {compressing ? 'Compressing...' : avatarUrl ? 'Change Photo' : 'Choose Photo'}
                  </Button>
                  {avatarUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAvatarUrl(null);
                        setAvatarSizeKb(null);
                      }}
                    >
                      <X className="w-4 h-4 mr-1" aria-hidden="true" />
                      Remove
                    </Button>
                  )}
                </div>

                {avatarSizeKb !== null && (
                  <p className="text-xs font-semibold text-[#43516B] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-[#8AD927]" aria-hidden="true" />
                    Ready ({avatarSizeKb} KB)
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setStep(2);
                  }}
                  disabled={loading}
                  className="shrink-0"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                  Back
                </Button>
                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  disabled={loading || compressing}
                  className={styles.authSubmit}
                >
                  <Sparkles className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </div>
            </div>
          )}

          {/* Footer Link */}
          <div className="pt-3 border-t border-[#F0E4B8] text-center text-sm text-[#43516B]">
            Already have an account?{' '}
            <Link href={destination ? authHref('/login', destination) : '/login'} className="font-bold text-[#2879D8] hover:underline">
              Log In
            </Link>
          </div>
        </form>
      </div>
      </div>
    </main>
  );
}
