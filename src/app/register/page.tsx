'use client';

import { fetchWithTimeout } from '@/lib/network-request';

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
import { isValidUsername, validatePassword } from '@/lib/utils';
import { prepareProfilePicture } from '@/lib/prepare-profile-picture';
import { BibleIntroduction, JourneyWelcome } from '@/components/game/BibleIntroduction';

export default function RegisterPage() {
  const [destination, setDestination] = useState<string | null>(null);
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('redirect');
    if (requested) queueMicrotask(() => setDestination(safeReturnPath(requested)));
  }, []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [intro, setIntro] = useState(true);
  const [welcome, setWelcome] = useState(false);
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
  const [checkingUsername, setCheckingUsername] = useState(false);

  const usernameValid = isValidUsername(username);
  const passwordCheck = validatePassword(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleNextStep1 = async () => {
    if (checkingUsername) return;
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!usernameValid) {
      setError('Username must be 3–20 characters (letters, numbers, and underscores only).');
      return;
    }
    setCheckingUsername(true);
    try {
      const response = await fetchWithTimeout('/api/auth/username', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Unable to check username. Please try again.');
        return;
      }
      if (!result.available) {
        setError('This username is already taken. Please choose another.');
        return;
      }
      setStep(2);
    } catch {
      setError('Unable to check username. Please try again.');
    } finally {
      setCheckingUsername(false);
    }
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
      const { dataUrl, size: sizeBytes } = await prepareProfilePicture(file);
      setAvatarUrl(dataUrl);
      setAvatarSizeKb(Math.max(1, Math.round(sizeBytes / 1024)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process that image. Please try another photo.');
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
      const res = await fetchWithTimeout('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          password,
          confirmPassword,
          avatarUrl,
          preferredDifficulty: 'easy',
          favoriteTopic: null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (json.error?.code === 'USERNAME_TAKEN') setStep(1);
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
    <main className={`${styles.auth} ${styles.signup}`}>
      <div className={styles.authGrid}>
        <aside className={styles.authArt} aria-label="Bible adventure">
          <div className={styles.authArtCopy}>
            <p className={styles.authArtKicker}>Bible Quest</p>
            <h2>Begin your quest</h2>
            <p>Set up your player to explore Scripture.</p>
          </div>

        </aside>
      <div className={styles.authForm}>
        <header className={styles.signupHeader}>
          <div className={styles.signupStep} aria-label={`Registration step ${step} of 3`}>
            <span><span className={styles.signupStepIcon}>{step === 1 ? <User size={19} /> : step === 2 ? <Lock size={19} /> : <Camera size={19} />}</span> Step {step} of 3</span>
            <div className={styles.signupProgress} role="progressbar" aria-label="Registration progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}>
              {[1, 2, 3].map(n => <span key={n} data-active={n <= step} />)}
            </div>
          </div>
          <h1>{step === 1 ? 'Create your player' : step === 2 ? 'Secure your account' : 'Add a profile photo'}</h1>
          <p>{step === 1 ? 'Enter your name and choose a username.' : step === 2 ? 'Choose a password and confirm it below.' : 'Personalize your player. You can skip the photo.'}</p>
        </header>

        {/* Wizard Card */}
        <form
          onSubmit={handleSubmit}
          className={styles.signupForm}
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
              <Input
                label="Full Name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={checkingUsername}
                placeholder="e.g. David Cruz"
                autoComplete="name"
                required
              />

              <Input
                label="Username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={checkingUsername}
                placeholder="e.g. david_quest"
                helperText="Choose a unique name. 3–20 letters, numbers, or underscores."
                autoComplete="username"
                required
              />

              <Button
                type="button"
                onClick={handleNextStep1}
                loading={checkingUsername}
                fullWidth
                size="lg"
                className={styles.authSubmit}
              >
                {checkingUsername ? 'Checking username' : 'Continue'}
                <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
              </Button>
            </div>
          )}

          {/* STEP 2: PASSWORD */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="new-password"
                  helperText="At least 8 characters."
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
              <div className="flex flex-col items-center gap-3">
                <div className="relative w-28 h-28 rounded-full border-4 border-[#17264A] bg-[#FFF9E8] flex items-center justify-center overflow-hidden shadow-sm">
                  {avatarUrl ? (
                    <Image unoptimized width={112} height={112}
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
                  loading={loading}
                  className={styles.authSubmit}
                >
                  <Sparkles className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </div>
            </div>
          )}

          {step === 1 && <div className={styles.signupFooter}>
            Already have an account?{' '}
            <Link href={destination ? authHref('/login', destination) : '/login'} className="font-bold text-[#2879D8] hover:underline">
              Log In
            </Link>
          </div>}
        </form>
      </div>
      </div>
    </main>
  );
}
