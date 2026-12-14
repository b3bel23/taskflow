import { describe, expect, it } from 'vitest';
import { followVisibleWeek, isCurrentWeek } from './visibleWeek';

// v2-semana-calendario T2 (A3: SEM-09, SEM-10, EDGE-03). Esperados escritos à
// mão: a semana de 2026-09-14 vai de segunda 14 a domingo 20.
describe('followVisibleWeek', () => {
  it('vendo a semana atual, virada domingo → segunda: passa para a nova segunda (SEM-09)', () => {
    expect(followVisibleWeek('2026-09-20', '2026-09-21', '2026-09-14')).toBe('2026-09-21');
  });

  it('vendo uma semana futura, virada domingo → segunda: semana visível inalterada (SEM-10)', () => {
    expect(followVisibleWeek('2026-09-20', '2026-09-21', '2026-10-05')).toBe('2026-10-05');
  });

  it('vendo uma semana passada, virada domingo → segunda: semana visível inalterada (SEM-10)', () => {
    expect(followVisibleWeek('2026-09-20', '2026-09-21', '2026-09-07')).toBe('2026-09-07');
  });

  it('virada dentro da mesma semana (quarta → quinta): semana inalterada', () => {
    expect(followVisibleWeek('2026-09-16', '2026-09-17', '2026-09-14')).toBe('2026-09-14');
  });

  it('relógio volta para a semana anterior, vendo a semana atual: acompanha a semana da nova data (EDGE-03)', () => {
    expect(followVisibleWeek('2026-09-16', '2026-09-09', '2026-09-14')).toBe('2026-09-07');
  });

  it('relógio volta para a semana anterior, vendo outra semana: fica onde está', () => {
    expect(followVisibleWeek('2026-09-16', '2026-09-09', '2026-09-28')).toBe('2026-09-28');
  });
});

describe('isCurrentWeek', () => {
  it('semana que contém hoje (domingo, último dia): true', () => {
    expect(isCurrentWeek('2026-09-14', '2026-09-20')).toBe(true);
  });

  it('semana que contém hoje (segunda, primeiro dia): true', () => {
    expect(isCurrentWeek('2026-09-14', '2026-09-14')).toBe(true);
  });

  it('semana seguinte à de hoje: false', () => {
    expect(isCurrentWeek('2026-09-21', '2026-09-20')).toBe(false);
  });

  it('semana anterior à de hoje: false', () => {
    expect(isCurrentWeek('2026-09-07', '2026-09-14')).toBe(false);
  });
});
