'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { clearPlayerSnapshot } from '@/lib/cache/player-snapshot';
import { notifyPlayerTabs } from '@/lib/cache/tab-events';
import { prepareProfilePicture } from '@/lib/prepare-profile-picture';
import { getInitials } from '@/lib/utils';
import { useToast } from '@/components/feedback/ToastProvider';

interface PictureProps {
  name: string;
  avatarUrl: string | null;
}

export function ProfilePicture({ name, avatarUrl }: PictureProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);
  const [stage, setStage] = useState<'idle' | 'processing' | 'saving' | 'removing'>('idle');
  const [modal, setModal] = useState<'preview' | 'remove' | null>(null);
  const [dialogView, setDialogView] = useState<'preview' | 'remove'>('preview');
  const [preview, setPreview] = useState<{ dataUrl: string; size: number } | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (modal && !element.open) element.showModal();
    if (!modal && element.open) element.close();
  }, [modal]);

  function closeDialog() {
    if (busy.current) return;
    setModal(null);
    setError('');
    requestAnimationFrame(() => changeButton.current?.focus());
  }

  async function selectPicture(file?: File) {
    if (!file || busy.current) return;
    busy.current = true;
    setStage('processing');
    setError('');
    setStatus('');
    try {
      const picture = await prepareProfilePicture(file);
      setPreview(picture);
      setDialogView('preview');
      setModal('preview');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process this picture.');
    } finally {
      busy.current = false;
      setStage('idle');
      if (input.current) input.current.value = '';
    }
  }

  async function savePicture(value: string | null) {
    if (busy.current || !user) return;
    busy.current = true;
    setStage(value ? 'saving' : 'removing');
    setError('');
    setStatus('');
    try {
      const response = await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: value }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message || 'Could not update your picture. Please try again.');
      queryClient.setQueryData<{ profile: { avatarUrl: string | null } }>(['user', user.id], old =>
        old ? { ...old, profile: { ...old.profile, avatarUrl: result.avatarUrl } } : old);
      await clearPlayerSnapshot(user.id);
      void queryClient.invalidateQueries({ queryKey: ['user', user.id] });
      void queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      notifyPlayerTabs('changed');
      notify({ kind: 'success', title: value ? 'Profile picture updated' : 'Profile picture removed', message: 'Your profile changes are saved.' });
      setModal(null);
      requestAnimationFrame(() => changeButton.current?.focus());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your picture. Please try again.');
    } finally {
      busy.current = false;
      setStage('idle');
    }
  }

  return (
    <section className="ui-panel max-w-3xl space-y-4 p-5 sm:p-6" aria-labelledby="profile-picture-title">
      <h2 id="profile-picture-title" className="font-display text-xl font-bold">Profile Picture</h2>
      <div className="flex flex-wrap items-center gap-4">
        {avatarUrl ? (
          <Image unoptimized width={80} height={80} src={avatarUrl} alt="Current profile picture" className="h-20 w-20 rounded-full border-2 border-[#17264a] object-cover" />
        ) : (
          <span className="grid h-20 w-20 place-items-center rounded-full border-2 border-[#17264a] bg-primary font-display text-xl font-bold text-[#17264a]" aria-label="Default avatar">
            {getInitials(name)}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile picture"
            className="sr-only" tabIndex={-1} onChange={event => void selectPicture(event.target.files?.[0])} />
          <button ref={changeButton} type="button" disabled={stage !== 'idle'} onClick={() => input.current?.click()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-[#17264a] bg-[#ffd447] px-4 font-bold text-[#17264a]">
            <ImagePlus size={18} aria-hidden="true" /> {stage === 'processing' ? 'Processing…' : 'Change Picture'}
          </button>
          {avatarUrl && <button type="button" disabled={stage !== 'idle'} onClick={() => { setError(''); setStatus(''); setPreview(null); setDialogView('remove'); setModal('remove'); }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#b94b48] px-3 font-bold text-[#983d39]">
            <Trash2 size={16} aria-hidden="true" /> Remove Picture
          </button>}
        </div>
      </div>
      <p role="status" aria-live="polite" className="text-sm font-semibold text-[#23865b]">{status || (stage === 'processing' ? 'Processing picture…' : '')}</p>
      {!modal && error && <p role="alert" className="text-sm font-semibold text-[#983d39]">{error}</p>}
      <dialog ref={dialog} aria-labelledby="picture-dialog-title"
        onCancel={event => { event.preventDefault(); closeDialog(); }}
        onClick={event => { if (event.target === event.currentTarget) closeDialog(); }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border-2 border-[#17264a] bg-[#fff9e9] p-5 text-[#17264a] shadow-xl backdrop:bg-[#17264a]/50">
        <div className="space-y-4">
          <h2 id="picture-dialog-title" className="font-display text-xl font-bold">{dialogView === 'remove' ? 'Remove profile picture?' : 'Preview picture'}</h2>
          {dialogView === 'preview' && preview && (
            <div className="space-y-2">
              <Image unoptimized width={144} height={144} src={preview.dataUrl} alt="Profile picture preview" className="mx-auto aspect-square w-36 rounded-full border-2 border-[#17264a] object-cover" />
              <p className="text-center text-sm">{Math.ceil(preview.size / 1000)} KB</p>
            </div>
          )}
          {dialogView === 'remove' && <p>Your default avatar will be shown instead.</p>}
          {error && <p role="alert" className="text-sm font-semibold text-[#983d39]">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={stage !== 'idle'} onClick={closeDialog} className="min-h-11 rounded-xl border border-[#17264a] px-4 font-bold">Cancel</button>
            <button type="button" disabled={stage !== 'idle'} onClick={() => void savePicture(modal === 'remove' ? null : preview!.dataUrl)}
              className="min-h-11 rounded-xl border-2 border-[#17264a] bg-[#ffd447] px-4 font-bold disabled:opacity-60">
              {stage === 'saving' ? 'Uploading…' : stage === 'removing' ? 'Removing…' : dialogView === 'remove' ? 'Remove' : 'Save Picture'}
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
