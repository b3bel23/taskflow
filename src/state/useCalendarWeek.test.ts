import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCalendarWeek } from './useCalendarWeek';

// v2-semana-calendario T8. Esperados escritos à mão: 2026-09-14 é segunda e a
// semana vai até domingo 2026-09-20.
describe('useCalendarWeek', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-16T12:00:00')); // quarta-feira
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('montagem mostra a semana atual, segunda a domingo (NAV-07)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    expect(result.current.today).toBe('2026-09-16');
    expect(result.current.days).toEqual([
      '2026-09-14',
      '2026-09-15',
      '2026-09-16',
      '2026-09-17',
      '2026-09-18',
      '2026-09-19',
      '2026-09-20',
    ]);
    expect(result.current.label).toBe('14 – 20 set');
    expect(result.current.isCurrent).toBe(true);
    expect(result.current.navigationAnnouncement).toBeNull();
  });

  it('goNext e goPrev andam 7 dias (NAV-01, NAV-02)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    act(() => result.current.goNext());
    expect(result.current.days[0]).toBe('2026-09-21');
    expect(result.current.days[6]).toBe('2026-09-27');
    expect(result.current.isCurrent).toBe(false);

    act(() => result.current.goPrev());
    act(() => result.current.goPrev());
    expect(result.current.days[0]).toBe('2026-09-07');
    expect(result.current.days[6]).toBe('2026-09-13');
  });

  it('navega 100 semanas para frente e para trás sem limite (NAV-09)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    for (let i = 0; i < 100; i += 1) {
      act(() => result.current.goNext());
    }
    expect(result.current.days[0]).toBe('2028-08-14');

    for (let i = 0; i < 200; i += 1) {
      act(() => result.current.goPrev());
    }
    expect(result.current.days[0]).toBe('2024-10-14');
  });

  it('goToday fora da semana atual volta para ela e anuncia (NAV-03)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    act(() => result.current.goNext());
    act(() => result.current.goNext());
    act(() => result.current.goToday());

    expect(result.current.days[0]).toBe('2026-09-14');
    expect(result.current.isCurrent).toBe(true);
    expect(result.current.navigationAnnouncement).toBe('Semana de 14 a 20 set');
  });

  it('goToday na semana atual não muda nada nem anuncia (NAV-04)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    act(() => result.current.goToday());

    expect(result.current.days[0]).toBe('2026-09-14');
    expect(result.current.navigationAnnouncement).toBeNull();
  });

  it('anuncia "Semana de 28 set a 4 out" após navegar para essa semana (NAV-06)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    act(() => result.current.goNext());
    expect(result.current.navigationAnnouncement).toBe('Semana de 21 a 27 set');
    act(() => result.current.goNext());
    expect(result.current.navigationAnnouncement).toBe('Semana de 28 set a 4 out');
  });

  it('virada de dia no meio da semana move today em até 60 s e mantém a semana (SEM-08)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    act(() => {
      vi.setSystemTime(new Date('2026-09-17T00:00:10'));
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current.today).toBe('2026-09-17');
    expect(result.current.days[0]).toBe('2026-09-14');
  });

  it('virada domingo → segunda vendo a semana atual: acompanha a nova semana, sem anúncio (SEM-09)', () => {
    vi.setSystemTime(new Date('2026-09-20T23:59:30'));
    const { result } = renderHook(() => useCalendarWeek());

    act(() => {
      vi.setSystemTime(new Date('2026-09-21T00:00:31'));
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current.today).toBe('2026-09-21');
    expect(result.current.days[0]).toBe('2026-09-21');
    expect(result.current.isCurrent).toBe(true);
    expect(result.current.navigationAnnouncement).toBeNull();
  });

  it('virada domingo → segunda vendo outra semana: a semana visível fica (SEM-10)', () => {
    vi.setSystemTime(new Date('2026-09-20T23:59:30'));
    const { result } = renderHook(() => useCalendarWeek());
    act(() => result.current.goPrev());

    act(() => {
      vi.setSystemTime(new Date('2026-09-21T00:00:31'));
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current.today).toBe('2026-09-21');
    expect(result.current.days[0]).toBe('2026-09-07');
    expect(result.current.isCurrent).toBe(false);
  });

  it('relógio volta para a semana anterior: today é a nova data local e a tela acompanha (EDGE-03)', () => {
    const { result } = renderHook(() => useCalendarWeek());

    act(() => {
      vi.setSystemTime(new Date('2026-09-09T12:00:00'));
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current.today).toBe('2026-09-09');
    expect(result.current.days[0]).toBe('2026-09-07');
  });
});
