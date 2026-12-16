'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Eye, EyeOff, CheckCircle } from 'lucide-react';
import { BrandWordmark } from '@/components/layout/brand-wordmark';

interface RegisterForm {
  username: string;
  password: string;
  confirmPassword: string;
  email: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>();
  const password = watch('password') || '';

  const passwordRequirements = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', met: /[a-z]/.test(password) },
    { label: 'One number', met: /[0-9]/.test(password) },
  ];

  const onSubmit = async (data: RegisterForm) => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error?.message || 'Registration failed');
        return;
      }

      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <BrandWordmark size="compact" />
          <h1 className="teyo-wordmark text-3xl">
            <span className="teyo-wordmark-teyo">TEYO</span>{' '}
            <span className="text-text-primary">Bible</span>{' '}
            <span className="teyo-wordmark-quest">Quest</span>
          </h1>
          <p className="text-text-secondary mt-2">Grow in the Word. Play. Learn. Be Inspired.</p>
        </div>

        <Card className="game-card">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Create Account</CardTitle>
            <CardDescription>Enter your details to begin your Scripture journey</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {error && (
              <Alert variant="danger" className="animate-in">
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <Input
                  label="Username"
                  placeholder="Choose a username"
                  {...register('username', {
                    required: 'Username is required',
                    minLength: { value: 3, message: 'Username must be at least 3 characters' },
                    maxLength: { value: 20, message: 'Username must be less than 20 characters' },
                    pattern: { value: /^[a-zA-Z0-9_]+$/, message: 'Only letters, numbers, and underscores allowed' },
                  })}
                  error={errors.username?.message}
                  disabled={loading}
                  autoComplete="username"
                  autoFocus
                />
              </div>

              <div>
                <Input
                  label="Email (Optional)"
                  type="email"
                  placeholder="your@email.com"
                  {...register('email', {
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email format' },
                  })}
                  error={errors.email?.message}
                  disabled={loading}
                  autoComplete="email"
                  helperText="Used for account recovery. Optional but recommended."
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="form-label">Password</label>
                </div>
                <div className="relative">
                  <Input
                    label=""
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a password"
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 8, message: 'Password must be at least 8 characters' },
                    })}
                    error={errors.password?.message}
                    disabled={loading}
                    autoComplete="new-password"
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    }
                  />
                </div>
              </div>

              {password && (
                <div className="bg-slate-800/50 rounded-xl p-4 space-y-2 animate-in">
                  <p className="text-sm font-medium text-slate-300">Password strength:</p>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-300 rounded-full"
                      style={{
                        width: `${(passwordRequirements.filter(r => r.met).length / passwordRequirements.length) * 100}%`,
                        background: passwordRequirements.every(r => r.met) 
                          ? 'linear-gradient(to right, #22c55e, #4ade80)' 
                          : passwordRequirements.filter(r => r.met).length >= 2
                          ? 'linear-gradient(to right, #facc15, #fbbf24)'
                          : 'linear-gradient(to right, #ef4444, #f87171)'
                      }}
                    />
                  </div>
                  <ul className="space-y-1 text-xs">
                    {passwordRequirements.map((req, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckCircle className={`w-4 h-4 ${req.met ? 'text-green-500' : 'text-slate-500'}`} />
                        <span className={req.met ? 'text-green-400' : 'text-slate-500'}>
                          {req.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="form-label">Confirm Password</label>
                </div>
                <div className="relative">
                  <Input
                    label=""
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm your password"
                    {...register('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: value => value === password || 'Passwords do not match',
                    })}
                    error={errors.confirmPassword?.message}
                    disabled={loading}
                    autoComplete="new-password"
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    }
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={loading}
                disabled={loading}
              >
                Create Account
              </Button>

              <p className="text-center text-sm text-text-muted">
                By creating an account, you agree to our{' '}
                <Link href="/terms" className="text-primary-hover hover:text-blue-300">Terms of Service</Link>{' '}
                and{' '}
                <Link href="/privacy" className="text-primary-hover hover:text-blue-300">Privacy Policy</Link>
              </p>
            </form>

            <p className="text-center text-text-secondary text-sm">
              Already have an account?{' '}
              <Link href="/login" className="text-primary-hover hover:text-blue-300 font-semibold">
                Sign In
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}