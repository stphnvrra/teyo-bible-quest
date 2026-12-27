'use client';

import { useState, useEffect } from 'react';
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
import { User, Lock, Shield, Trash2, Eye, EyeOff, Loader2, Volume2, LogOut, Download } from 'lucide-react';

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
  const motion = useMotion();
  const { refreshUser, signOut } = useAuth();
  const { data: userData, isPending: loading, error: loadError, refetch: fetchUserData } = usePlayerData<UserData>();
  const [activeTab, setActiveTab] = useState<'profile' | 'sound' | 'security' | 'account'>('profile');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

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

  const handleDeleteAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!deletePassword || saving) return;
    setError('');
    setSaving(true);
    try {
      const response = await fetch('/api/user/profile', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: deletePassword }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setError(result.error?.message || 'Failed to delete account');
        return;
      }
      await signOut().catch(() => {});
      window.location.assign('/');
    } catch {
      setError('Could not delete your account. Please try again.');
    } finally { setSaving(false); }
  };

  const handleExport = async () => {
    if (saving) return;
    setSaving(true); setError(''); setSuccess('');
    try {
      const playerResponse = await fetch('/api/user');
      const player = await playerResponse.json();
      if (!playerResponse.ok || !player.success) throw new Error('Could not load player data.');
      const history: Record<string, unknown[]> = { quiz: [], matching: [] };
      for (const type of ['quiz', 'matching']) {
        let offset = 0;
        while (true) {
          const response = await fetch(`/api/user/history?type=${type}&limit=100&offset=${offset}`);
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error('Could not load game history.');
          history[type].push(...result.data);
          if (!result.meta?.hasMore || !result.data.length) break;
          offset += result.data.length;
        }
      }
      const { username, displayName, avatarUrl, createdAt } = player.data.profile;
      const blob = new Blob([JSON.stringify({
        profile: { username, displayName, avatarUrl, createdAt },
        stats: player.data.stats, achievements: player.data.achievements,
        dailyChallengeHistory: player.data.dailyChallengeHistory, history,
      }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'teyo-bible-quest-data.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSuccess('Your data export is ready.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Export failed. Please try again.'); }
    finally { setSaving(false); }
  };

  if (loading || (loadError && !userData)) {
    return <AppShell><main className="page-container space-y-5">
      <CollectionHero eyebrow="Player preferences" title="Settings" description="Manage your profile, sound and account." icon={Shield} />
      {loading ? <div className="ui-skeleton h-40" role="status" aria-label="Loading settings" /> :
        <section className={styles.empty} role="alert"><p>Settings could not be loaded.</p>
          <button className={styles.link} onClick={() => void fetchUserData()}>Try again</button>
        </section>}
    </main></AppShell>;
  }

  return (
    <AppShell>
      <main className="page-container space-y-5">
        <CollectionHero eyebrow="Player preferences" title="Settings" description="Manage your profile, sound and account." icon={Shield} />
        <div className="space-y-5">
          {activeTab === 'profile' && userData?.stats && <section className={styles.record}>
            <span className={styles.tile}><User aria-hidden="true" /></span>
            <div className={styles.recordBody}>
              <h2 className="font-display font-bold text-xl">{userData.profile.displayName || userData.profile.username}</h2>
              <div className={styles.profileStats}>
                <span>Level {userData.stats.level} · {userData.stats.totalXp} XP</span>
                {userData.levelProgress && <progress aria-label="Level progress" max={100} value={userData.levelProgress.progressPercent} />}
                <span>{userData.stats.currentStreak} day streak</span><span>{userData.stats.accuracy}% accuracy</span>
                <span>{userData.achievements?.length ?? 0} badges</span>
              </div>
              <button className={styles.link} onClick={() => document.getElementById('edit-player-name')?.focus()}>Edit Profile</button>
            </div>
          </section>}
          {/* Tabs */}
          <div className={styles.tabs + ' ' + styles.settingsTabs} aria-label="Settings sections">
            {[
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'sound', label: 'Sound', icon: Volume2 },
              { id: 'security', label: 'Security', icon: Lock },
              { id: 'account', label: 'Account', icon: Shield },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() => { setActiveTab(tab.id as 'profile' | 'sound' | 'security' | 'account'); setError(''); setSuccess(''); }}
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
                          window.location.assign('/login');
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

              <Card padding="none" className={styles.panel + " p-5 sm:p-6 max-w-3xl mt-5"}>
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
                    <span className="text-sm text-text-muted">Coming soon</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Account Tab */}
          {activeTab === 'account' && (
            <div className="animate-slide-up">
              {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
              {success && <Alert variant="success" className="mb-4">{success}</Alert>}
              <Card padding="none" className={styles.panel + " p-5 sm:p-6 max-w-3xl"}>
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
                      {deleteOpen && <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3">
                        <Input label="Confirm your password" type="password" autoComplete="current-password" required autoFocus value={deletePassword} onChange={e => setDeletePassword(e.target.value)} />
                        <div className="flex gap-3">
                          <Button type="submit" variant="danger" loading={saving}>Confirm deletion</Button>
                          <Button type="button" variant="outline" onClick={() => { setDeleteOpen(false); setDeletePassword(''); }}>Cancel</Button>
                        </div>
                      </form>}
                      <div className="flex items-center gap-4 pt-4 border-t border-red-500/30">
                        <Button 
                          variant="danger" 
                          onClick={() => { setDeleteOpen(true); setError(''); }}
                          loading={saving}
                          className="flex-1"
                        >
                          {saving ? 'Deleting...' : 'Delete My Account'}
                        </Button>
                      </div>
                    </div>

                    <div className="p-4 bg-background rounded-xl">
                      <h4 className="font-medium mb-2">Data Export</h4>
                      <p className="text-slate-400 text-sm mb-4">
                        Download a copy of your data including quiz history, achievements, and progress.
                      </p>
                      <Button variant="outline" className="w-full" onClick={handleExport} loading={saving}>
                        <Download size={18} /> Export My Data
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
