'use client';

import { fetchWithTimeout } from '@/lib/network-request';

import { ComponentSkeleton } from '@/components/ui/Skeletons';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { notifyPlayerTabs } from '@/lib/cache/tab-events';
import { clearPlayerSnapshot } from '@/lib/cache/player-snapshot';
import { usePlayerData } from '@/hooks/use-player-data';
import { CollectionHero } from '@/components/ui/CollectionHero';
import styles from '@/components/ui/collection-ui.module.css';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/app-shell';
import { AudioSettingsPanel } from '@/components/audio/audio-settings-panel';
import { useMotion } from '@/components/providers/MotionProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { ProfilePicture } from '@/components/profile/ProfilePicture';
import { User, Lock, Shield, Eye, EyeOff, Loader2, Volume2, LogOut } from 'lucide-react';
import { getInitials } from '@/lib/utils';

interface ProfileData {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
  isAdmin: boolean;
}

interface UserData {
  profile: ProfileData;
  stats: { totalXp:number; level:number; currentStreak:number; accuracy:number } | null;
  achievements?: unknown[];
  levelProgress?: { progressPercent:number };
}

export default function SettingsPage() {
  const router = useRouter();
  const motion = useMotion();
  const { user, refreshUser, signOut } = useAuth();
  const { data: userData, isPending: loading, error: loadError, refetch: fetchUserData } = usePlayerData<UserData>();
  const [activeTab, setActiveTab] = useState<'profile' | 'sound' | 'security'>('profile');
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

  const savedDisplayName = userData?.profile.displayName;
  useEffect(() => {
    if (savedDisplayName !== undefined) {
      queueMicrotask(() => setDisplayName(savedDisplayName || ''));
    }
  }, [savedDisplayName]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const response = await fetchWithTimeout('/api/user', {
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
      if (user) void clearPlayerSnapshot(user.id);
      notifyPlayerTabs('changed');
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
      const response = await fetchWithTimeout('/api/user', {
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

  if (loading || (loadError && !userData)) {
    return <AppShell><main className="page-container space-y-5" data-card-theme="settings">
      <CollectionHero eyebrow="Player preferences" title="Settings" description="Manage your profile, sound and security." icon={Shield} />
      {loading ? <ComponentSkeleton kind={activeTab === 'profile' ? 'profile' : 'form'} message="Loading settings…" /> :
        <section className={styles.empty} role="alert"><p>Settings could not be loaded.</p>
          <button className={styles.link} onClick={() => void fetchUserData()}>Try again</button>
        </section>}
    </main></AppShell>;
  }

  return (
    <AppShell>
      <main className="page-container space-y-5" data-card-theme="settings">
        <CollectionHero eyebrow="Player preferences" title="Settings" description="Manage your profile, sound and security." icon={Shield} />
        <div className="space-y-5">
          {activeTab === 'profile' && userData?.stats && <section className={styles.playerSummary} aria-label="Player summary">
            <div className={styles.summaryIdentity}>
              <span className={styles.summaryAvatar}>
                {userData.profile.avatarUrl
                  ? <Image src={userData.profile.avatarUrl} alt="" width={60} height={60} unoptimized />
                  : <span aria-hidden="true">{getInitials(userData.profile.displayName || userData.profile.username)}</span>}
              </span>
              <div className={styles.summaryName}>
                <h2>{userData.profile.displayName || userData.profile.username}</h2>
                <p>Level {userData.stats.level} · {userData.stats.totalXp} XP</p>
              </div>
              <button type="button" className={styles.link} onClick={() => document.getElementById('edit-player-name')?.focus()}>Edit Profile</button>
            </div>
            {userData.levelProgress && <progress className={styles.summaryProgress} aria-label="Level progress" max={100} value={userData.levelProgress.progressPercent} />}
            <dl className={styles.summaryMetrics}>
              <div><dt>Streak</dt><dd>{userData.stats.currentStreak} days</dd></div>
              <div><dt>Accuracy</dt><dd>{userData.stats.accuracy}%</dd></div>
              <div><dt>Badges</dt><dd>{userData.achievements?.length ?? 0}</dd></div>
            </dl>
          </section>}
          {/* Tabs */}
          <div className={styles.tabs + ' ' + styles.settingsTabs} aria-label="Settings sections">
            {[
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'sound', label: 'Sound', icon: Volume2 },
              { id: 'security', label: 'Security', icon: Lock },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() => { setActiveTab(tab.id as 'profile' | 'sound' | 'security'); setError(''); setSuccess(''); }}
                className={styles.tab}
              >
                <tab.icon className="w-4 h-4" aria-hidden="true" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sound Tab */}
          {activeTab === 'sound' && (
            <div className="space-y-4">
              <AudioSettingsPanel className="mx-auto" />
              <section className="ui-panel p-5">
                <h2 className="font-display text-xl font-bold">Motion</h2>
                <p className="text-text-secondary my-2">Reduce background stars and interface animations. Your device’s reduced-motion setting is always respected.</p>
                <label className="inline-flex items-center gap-3 min-h-11 font-bold">
                  <input type="checkbox" checked={motion.disabled} onChange={e => motion.setDisabled(e.target.checked)} />
                  Reduce motion
                </label>
              </section>
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="animate-slide-up space-y-5">
              {userData && <ProfilePicture name={userData.profile.displayName || userData.profile.username} avatarUrl={userData.profile.avatarUrl} />}
              {error && <Alert variant="danger" className="mb-6">{error}</Alert>}
              {success && <Alert variant="success" className="mb-6">{success}</Alert>}

              <Card padding="none" className={styles.panel + " p-5 sm:p-6 max-w-3xl"}>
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
                        id="edit-player-name" value={displayName}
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
                        try {
                          await signOut();
                          router.replace('/login');
                        } catch {
                          setError('Could not log out. Please try again.');
                        }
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

              <Card padding="none" className={styles.panel + " p-5 sm:p-6 max-w-3xl"}>
                <CardHeader>
                  <CardTitle>Change Password</CardTitle>
                  <CardDescription>Update your password to keep your account secure</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handlePasswordChange} className="space-y-5">
                    <div>
                      <div className="relative">
                        <Input
                          label="Current Password"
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
                      <div className="relative">
                        <Input
                          label="New Password"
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
                      <div className="relative">
                        <Input
                          label="Confirm New Password"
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

                    <div className="bg-background rounded-xl p-4 space-y-2">
                      <p className="text-sm font-medium text-slate-300">Password requirements:</p>
                      <ul className="space-y-1 text-xs">
                        <li className="flex items-center gap-2"><span className="w-4 h-4 text-green-500">✓</span> At least 8 characters</li>
                      </ul>
                    </div>

                    <Button type="submit" className="w-full" loading={saving}>
                      {saving ? <span className="flex items-center justify-center gap-2"><span className="animate-spin">⟳</span> Updating...</span> : 'Update Password'}
                    </Button>
                  </form>
                </CardContent>
              </Card>

            </div>
          )}

        </div>
      </main>
    </AppShell>
  );
}
