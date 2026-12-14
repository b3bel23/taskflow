import styles from './WeekNavigation.module.css';

export interface WeekNavigationProps {
  label: string;
  isCurrent: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  announcement: string | null;
}

// ‹ rótulo › e "Voltar para hoje" (NAV-04..06). Só recebe dados e callbacks:
// quem guarda a semana visível é `useCalendarWeek`. Os botões são `<button>`
// nativos, então Tab, Enter e Espaço funcionam sem código extra. Na semana
// atual "Voltar para hoje" usa `aria-disabled` (não `disabled`) para continuar
// focável e anunciado; o handler ignora o clique. A região `aria-live` fica
// sempre montada e só o texto muda.
export function WeekNavigation({ label, isCurrent, onPrev, onNext, onToday, announcement }: WeekNavigationProps) {
  return (
    <div className={styles.navigation}>
      <button type="button" className={styles.arrow} aria-label="Semana anterior" onClick={onPrev}>
        <span aria-hidden="true">‹</span>
      </button>
      <span className={styles.label}>{label}</span>
      <button type="button" className={styles.arrow} aria-label="Próxima semana" onClick={onNext}>
        <span aria-hidden="true">›</span>
      </button>
      <button
        type="button"
        className={styles.today}
        aria-disabled={isCurrent ? 'true' : undefined}
        onClick={() => {
          if (!isCurrent) {
            onToday();
          }
        }}
      >
        Voltar para hoje
      </button>
      <p className={styles.announcement} aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
