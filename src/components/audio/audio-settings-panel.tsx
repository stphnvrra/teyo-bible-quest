'use client';

import { CheckCircle2, Headphones, Music2, Volume2, X } from 'lucide-react';
import { useGameAudio } from '@/hooks/use-game-audio';
import { useAmbientMusic } from '@/components/providers/AmbientMusicProvider';
import styles from './audio-settings-panel.module.css';

interface AudioSettingsPanelProps {
  className?: string;
  onClose?: () => void;
}

export function AudioSettingsPanel({ className = '', onClose }: AudioSettingsPanelProps) {
  const music = useAmbientMusic();
  const audio = useGameAudio();
  const previews = [
    ['Correct', audio.playCorrect], ['Incorrect', audio.playIncorrect],
    ['Click', audio.playClick], ['XP gain', audio.playXP],
    ['Level up', audio.playLevelUp], ['Achievement', audio.playAchievement],
    ['Complete', audio.playCompletion], ['Streak', audio.playStreak], ['Match', audio.playMatch],
  ] as const;

  return (
    <section className={`ui-panel ${styles.panel} ${className}`} aria-label="Audio settings">
      <header className={styles.header}>
        <span className={styles.icon}><Headphones size={22} aria-hidden="true" /></span>
        <div><h2>Audio Settings</h2><p>Adjust the sounds of your quest.</p></div>
        {onClose && <button type="button" className={styles.close} onClick={onClose} aria-label="Close audio settings"><X size={20} /></button>}
      </header>
      <div className={styles.group}>
        <div className={styles.control}>
          <span className={styles.icon}><Volume2 size={20} aria-hidden="true" /></span>
          <div><h3>Sound effects</h3><p>Feedback during games and navigation.</p></div>
          <button type="button" role="switch" aria-label="Sound effects" aria-checked={audio.enabled} className={styles.toggle} onClick={audio.toggleAudio}><span /></button>
        </div>
        <div className={styles.volume}>
          <label htmlFor="effects-volume">Effects volume <strong>{Math.round(audio.volume * 100)}%</strong></label>
          <input id="effects-volume" type="range" min="0" max="100" value={Math.round(audio.volume * 100)} onChange={e => audio.setVolume(Number(e.target.value) / 100)} />
        </div>
      </div>
      <div className={styles.group}>
        <div className={styles.control}>
          <span className={styles.icon}><Music2 size={20} aria-hidden="true" /></span>
          <div><h3>Background music</h3><p>Ambient music throughout the site and games.</p></div>
          <button type="button" role="switch" aria-label="Background music" aria-checked={music.playing} className={styles.toggle} onClick={music.toggle}><span /></button>
        </div>
        <div className={styles.volume}>
          <label htmlFor="ambient-music-volume">Music volume <strong>{Math.round(music.volume * 100)}%</strong></label>
          <input id="ambient-music-volume" type="range" min="0" max="100" value={Math.round(music.volume * 100)} onChange={e => music.setVolume(Number(e.target.value) / 100)} />
        </div>
      </div>
      <div className={styles.group}>
        <h3 className={styles.previewTitle}><CheckCircle2 size={18} aria-hidden="true" /> Preview sounds</h3>
        <div className={styles.previews}>
          {previews.map(([label, play]) => <button type="button" key={label} onClick={play}>{label}</button>)}
        </div>
      </div>
    </section>
  );
}
