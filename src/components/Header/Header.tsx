import { ThemeToggle } from '../ThemeToggle/ThemeToggle';
import { WeekCounter, type WeekCounterProps } from '../WeekCounter/WeekCounter';
import { WeekNavigation, type WeekNavigationProps } from '../WeekNavigation/WeekNavigation';
import styles from './Header.module.css';

export interface HeaderProps {
  navigation: WeekNavigationProps;
  counter: WeekCounterProps;
}

// Faixa fina no topo, fora da grade de dias. Título à esquerda, navegação de
// semana e contador no meio (v2-semana-calendario, A14), Alternador de Tema à
// direita (UX-DR2). Só recebe dados e callbacks: nunca `dispatch`.
export function Header({ navigation, counter }: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>TaskFlow</h1>
      <div className={styles.week}>
        <WeekNavigation {...navigation} />
        <WeekCounter {...counter} />
      </div>
      <ThemeToggle />
    </header>
  );
}
