import { getWeekStart } from '../constants/week';

// Regra A3 (v2-semana-calendario): quando a data local muda com o app
// aberto, a tela acompanha a nova semana atual só se a pessoa estava vendo a
// semana atual. Se estava vendo outra semana, fica onde está (SEM-09,
// SEM-10). O mesmo vale quando o relógio volta no tempo (EDGE-03).
export function followVisibleWeek(
  prevTodayISO: string,
  nextTodayISO: string,
  visibleStartISO: string,
): string {
  if (visibleStartISO === getWeekStart(prevTodayISO)) {
    return getWeekStart(nextTodayISO);
  }
  return visibleStartISO;
}

export function isCurrentWeek(visibleStartISO: string, todayISO: string): boolean {
  return visibleStartISO === getWeekStart(todayISO);
}
