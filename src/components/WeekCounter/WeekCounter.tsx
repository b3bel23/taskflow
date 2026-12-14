import styles from './WeekCounter.module.css';

export interface WeekCounterProps {
  done: number;
  total: number;
}

// "Semana X/Y" (CONT-01, CONT-04) com o nome acessível por extenso (CONT-02).
export function WeekCounter({ done, total }: WeekCounterProps) {
  return (
    <p className={styles.counter} aria-label={`${done} de ${total} tarefas concluídas nesta semana`}>
      Semana {done}/{total}
    </p>
  );
}
