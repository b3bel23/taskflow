import { useCallback, useEffect, useMemo, useState } from 'react';
import { addWeeks, formatWeekRange, getCalendarWeek, getTodayISO, getWeekStart } from '../constants/week';
import { followVisibleWeek, isCurrentWeek } from './visibleWeek';

// Checagem a cada ~60 s é suficiente (AD-013): não precisa de precisão de
// segundo, e só re-renderiza quando a data local muda.
const CLOCK_RECHECK_INTERVAL_MS = 60_000;

interface CalendarWeekState {
  today: string;
  visibleStart: string;
  announcement: string | null;
}

export interface CalendarWeek {
  today: string;
  days: string[];
  label: string;
  isCurrent: boolean;
  goPrev: () => void;
  goNext: () => void;
  goToday: () => void;
  navigationAnnouncement: string | null;
}

// "28 set – 4 out" → "Semana de 28 set a 4 out" (NAV-06).
function announceWeek(weekStartISO: string): string {
  return `Semana de ${formatWeekRange(weekStartISO).replace(' – ', ' a ')}`;
}

// Único dono do relógio da tela (AD-013): guarda `today` e a semana visível
// (estado React, nunca persistido — A5) e expõe a navegação. O acompanhamento
// automático da virada de dia/semana segue `followVisibleWeek` (A3) e não gera
// anúncio.
export function useCalendarWeek(): CalendarWeek {
  const [state, setState] = useState<CalendarWeekState>(() => {
    const today = getTodayISO();
    return { today, visibleStart: getWeekStart(today), announcement: null };
  });

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const nextToday = getTodayISO();
      setState((prev) =>
        prev.today === nextToday
          ? prev
          : {
              today: nextToday,
              visibleStart: followVisibleWeek(prev.today, nextToday, prev.visibleStart),
              announcement: null,
            },
      );
    }, CLOCK_RECHECK_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  const goTo = useCallback((nextStart: (prev: CalendarWeekState) => string) => {
    setState((prev) => {
      const visibleStart = nextStart(prev);
      return { ...prev, visibleStart, announcement: announceWeek(visibleStart) };
    });
  }, []);

  const goPrev = useCallback(() => goTo((prev) => addWeeks(prev.visibleStart, -1)), [goTo]);
  const goNext = useCallback(() => goTo((prev) => addWeeks(prev.visibleStart, 1)), [goTo]);

  // Na semana atual não faz nada nem anuncia (NAV-04).
  const goToday = useCallback(() => {
    setState((prev) =>
      isCurrentWeek(prev.visibleStart, prev.today)
        ? prev
        : {
            ...prev,
            visibleStart: getWeekStart(prev.today),
            announcement: announceWeek(getWeekStart(prev.today)),
          },
    );
  }, []);

  const days = useMemo(() => getCalendarWeek(state.visibleStart), [state.visibleStart]);

  return {
    today: state.today,
    days,
    label: formatWeekRange(state.visibleStart),
    isCurrent: isCurrentWeek(state.visibleStart, state.today),
    goPrev,
    goNext,
    goToday,
    navigationAnnouncement: state.announcement,
  };
}
