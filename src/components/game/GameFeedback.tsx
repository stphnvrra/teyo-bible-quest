import { BookOpen, CheckCircle2, XCircle } from 'lucide-react';
import { XpCoin } from '@/components/icons/game-icons';
import styles from './play.module.css';

export function GameFeedback({ correct, matched = false, xp = 0, answer, explanation, reference, translation }: {
  correct: boolean; matched?: boolean; xp?: number; answer?: string;
  explanation: string; reference?: string; translation?: string;
}) {
  // Some source explanations begin with the same reference shown below.
  const prefix = reference ? `${reference}:` : '';
  const detail = prefix && explanation.startsWith(prefix) ? explanation.slice(prefix.length).trimStart() : explanation;
  const StatusIcon = correct ? CheckCircle2 : XCircle;
  return <div className={`${styles.feedback} ${correct ? styles.feedbackCorrect : styles.feedbackWrong}`} role="status" aria-live="polite">
    <div className={styles.feedbackHeader}>
      <h2><StatusIcon size={21} aria-hidden="true" />{correct ? (matched ? 'Matched!' : 'Correct!') : 'Keep Learning'}</h2>
      {xp > 0 && <span className={styles.reward} data-xp-source><XpCoin size={16} aria-hidden="true" /> +{xp} XP</span>}
    </div>
    {answer && <p className={styles.feedbackAnswer}><strong>Correct answer</strong><span>{answer}</span></p>}
    {detail && <p className={styles.feedbackDetail}>{detail}</p>}
    {reference && <p className={styles.feedbackReference}><BookOpen size={16} aria-hidden="true" /><span>{reference}{translation && ` · ${translation}`}</span></p>}
  </div>;
}
