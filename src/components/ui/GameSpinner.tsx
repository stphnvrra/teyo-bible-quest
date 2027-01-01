import styles from './loading.module.css';

/** Decorative spinner. The surrounding control or status supplies the label. */
export function GameSpinner({ size = 'sm' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <span aria-hidden="true" className={styles.spinner} data-size={size} />;
}
