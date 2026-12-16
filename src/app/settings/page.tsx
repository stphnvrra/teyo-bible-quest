'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/app-shell';
import { AudioSettingsPanel } from '@/components/audio/audio-settings-panel';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { User, Lock, Shield, Trash2, Eye, EyeOff, Loader2, ArrowLeft, Volume2, LogOut } from 'lucide-react';

interface ProfileData {
  username: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  createdAt: string;
  isAdmin: boolean;
}

interface UserData {
  profile: ProfileData;
  stats: Record<string, unknown> | null;
}

export default function SettingsPage() {
  const { refreshUser } = useAuth();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'sound' | 'security' | 'account'>('profile');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  // Profile form
  const [displayName, setDisplayName] = useState('');

  // Security form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const fetchUserData = useCallback(async () => {
    try {
      const response = await fetch('/api/user');
      const result = await response.json();
      if (result.success) {
        setUserData(result.data);
        setDisplayName(result.data.profile.displayName || '');
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const response = await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName }),
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error?.message || 'Failed to update profile');
        return;
      }

      setSuccess('Profile updated successfully');
      await refreshUser();
      fetchUserData();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match');
      setSaving(false);
      return;
    }

    try {
      const response = await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error?.message || 'Failed to change password');
        return;
      }

      setSuccess('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return;
    }

    if (!confirm('This will permanently delete all your data including quiz history, achievements, and progress. Are you absolutely sure?')) {
      return;
    }

    setError('');
    setSaving(true);

    try {
      const response = await fetch('/api/user', {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error?.message || 'Failed to delete account');
        return;
      }

      // Sign out and redirect
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" role="status" aria-label="Loading settings" />
      </main>
    );
  }

  return (
    <AppShell>
      <main className="page-container">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-text-primary">Settings</h1>
              <p className="text-text-secondary mt-1">Manage your account and preferences</p>
            </div>
            <Link href="/dashboard" className="hidden sm:block">
              <Button variant="secondary">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Settings sections">
            {[
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'sound', label: 'Sound', icon: Volume2 },
              { id: 'security', label: 'Security', icon: Lock },
              { id: 'account', label: 'Account', icon: Shield },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id as 'profile' | 'sound' | 'security' | 'account')}
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors flex items-center gap-2 touch-target ${
                  activeTab === tab.id
                    ? 'bg-primary/20 text-blue-300 border border-primary/40'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface border border-transparent'
                }`}
              >
                <tab.icon className="w-4 h-4" aria-hidden="true" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sound Tab */}
          {activeTab === 'sound' && (
            <div>
              <AudioSettingsPanel className="mx-auto" />
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="animate-slide-up">
              {error && <Alert variant="danger" className="mb-6">{error}</Alert>}
              {success && <Alert variant="success" className="mb-6">{success}</Alert>}

              <Card className="game-card">
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>Update your public display name</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleProfileUpdate} className="space-y-5">
                    <div>
                      <Input
                        label="Username"
                        value={userData?.profile.username || ''}
                        disabled
                        helperText="Your username cannot be changed"
                      />
                    </div>

                    <div>
                      <Input
                        label="Display Name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Enter your display name"
                      />
                    </div>

                    <Button type="submit" className="w-full" loading={saving}>
                      {saving ? <Loader2 className="w-4 h-4 mr-2" /> : null}
                      Save Changes
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full border-2 border-[#F04455] text-[#F04455] hover:bg-[#F04455]/10 font-display font-bold"
                      onClick={async () => {
                        await fetch('/api/auth/logout', { method: 'POST' });
                        window.location.assign('/login');
                      }}
                    >
                      <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
                      Log Out
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="animate-slide-up">
              {error && <Alert variant="danger" className="mb-6">{error}</Alert>}
              {success && <Alert variant="success" className="mb-6">{success}</Alert>}

              <Card className="game-card">
                <CardHeader>
                  <CardTitle>Change Password</CardTitle>
                  <CardDescription>Update your password to keep your account secure</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handlePasswordChange} className="space-y-5">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="form-label">Current Password</label>
                      </div>
                      <div className="relative">
                        <Input
                          label=""
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter current password"
                          autoComplete="current-password"
                          rightIcon={
                            <button
                              type="button"
                              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                              aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                            >
                              {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="form-label">New Password</label>
                      </div>
                      <div className="relative">
                        <Input
                          label=""
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          autoComplete="new-password"
                          rightIcon={
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                              aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                            >
                              {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="form-label">Confirm New Password</label>
                      </div>
                      <div className="relative">
                        <Input
                          label=""
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Confirm new password"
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

                    <div className="bg-slate-800/50 rounded-xl p-4 space-y-2">
                      <p className="text-sm font-medium text-slate-300">Password requirements:</p>
                      <ul className="space-y-1 text-xs">
                        <li className="flex items-center gap-2"><span className="w-4 h-4 text-green-500">✓</span> At least 8 characters</li>
                        <li className="flex items-center gap-2"><span className="w-4 h-4 text-green-500">✓</span> One uppercase letter</li>
                        <li className="flex items-center gap-2"><span className="w-4 h-4 text-green-500">✓</span> One lowercase letter</li>
                        <li className="flex items-center gap-2"><span className="w-4 h-4 text-green-500">✓</span> One number</li>
                      </ul>
                    </div>

                    <Button type="submit" className="w-full" loading={saving}>
                      {saving ? <span className="flex items-center justify-center gap-2"><span className="animate-spin">⟳</span> Updating...</span> : 'Update Password'}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="game-card mt-6">
                <CardHeader>
                  <CardTitle>Two-Factor Authentication</CardTitle>
                  <CardDescription>Add an extra layer of security to your account</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Authenticator App</p>
                      <p className="text-slate-400 text-sm">Not enabled</p>
                    </div>
                    <Button variant="outline" disabled>
                      Enable 2FA
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Account Tab */}
          {activeTab === 'account' && (
            <div className="animate-slide-up">
              <Card className="game-card border-red-500/30">
                <CardHeader>
                  <CardTitle className="text-red-400">Danger Zone</CardTitle>
                  <CardDescription>Irreversible actions that cannot be undone</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center flex-shrink-0">
                          <Trash2 className="w-5 h-5 text-red-400" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-red-400">Delete Account</h4>
                          <p className="text-slate-400 text-sm mt-1">
                            Permanently delete your account and all associated data. 
                            This includes your quiz history, achievements, progress, and profile information.
                            This action cannot be undone.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 pt-4 border-t border-red-500/30">
                        <Button 
                          variant="danger" 
                          onClick={handleDeleteAccount}
                          loading={saving}
                          className="flex-1"
                        >
                          {saving ? 'Deleting...' : 'Delete My Account'}
                        </Button>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-800/50 rounded-xl">
                      <h4 className="font-medium mb-2">Data Export</h4>
                      <p className="text-slate-400 text-sm mb-4">
                        Download a copy of your data including quiz history, achievements, and progress.
                      </p>
                      <Button variant="outline" className="w-full" disabled>
                        Export My Data
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}
