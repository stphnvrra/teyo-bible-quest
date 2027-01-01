import { GameSpinner } from './GameSpinner';
import { devotionalMessages, type DevotionalMessage } from '@/lib/devotional-messages';
import styles from './loading.module.css';

/** A viewport-centered status for page and section loading states. */
export function CenteredLoading({ message = 'Preparing your quest…', devotional }: {
  message?: string;
  devotional?: DevotionalMessage;
}) {
  return <div className={styles.loadingLabel} data-centered-loading role="status">
    <GameSpinner size="lg" />
    <span>{message}</span>
    {devotional && <small aria-hidden="true">{devotionalMessages[devotional]}</small>}
  </div>;
}

export function LoadingMessage({ message }: { message: string }) {
  return <span className={styles.inlineLoading} role="status">
    <GameSpinner /> {message}
  </span>;
}
