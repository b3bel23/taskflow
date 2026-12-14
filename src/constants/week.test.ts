import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addWeeks,
  formatDayHeading,
  formatOverdueSince,
  formatWeekRange,
  getCalendarWeek,
  getTodayISO,
  getWeekStart,
  getWeekWindow,
  getWeekdayIndex,
  getWeekdayLabel,
  isValidTime,
  parseISODateLocal,
  toISODate,
} from './week';

// Mesmo espírito do antigo `days.test.ts` (Story 5.1 deletou-o): todo
// "esperado" aqui é um literal fixo, escrito à mão, NUNCA construído
// chamando as próprias funções deste módulo — senão uma regressão na lógica
// de mapeamento dia-da-semana/formatação passaria despercebida (esperado e
// obtido derivando juntos do mesmo bug).
describe('getWeekdayLabel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const cases: Array<[string, string, string]> = [
    ['2026-09-14', 'segunda', 'Segunda-feira'],
    ['2026-09-15', 'terça', 'Terça-feira'],
    ['2026-09-16', 'quarta', 'Quarta-feira'],
    ['2026-09-17', 'quinta', 'Quinta-feira'],
    ['2026-09-18', 'sexta', 'Sexta-feira'],
    ['2026-09-19', 'sábado', 'Sábado'],
    ['2026-09-20', 'domingo', 'Domingo'],
  ];

  it.each(cases)('mapeia %s (%s) para "%s"', (isoDate, _label, expected) => {
    expect(getWeekdayLabel(isoDate)).toBe(expected);
  });

  it('domingo (getDay() === 0) mapeia para "Domingo", não para o primeiro rótulo da lista por engano', () => {
    expect(new Date('2026-09-20T12:00:00').getDay()).toBe(0);
    expect(getWeekdayLabel('2026-09-20')).toBe('Domingo');
  });
});

describe('getWeekdayIndex', () => {
  it('domingo (2026-09-20) é o índice 0 de Date#getDay()', () => {
    expect(getWeekdayIndex('2026-09-20')).toBe(0);
  });

  it('sábado (2026-09-19) é o índice 6 de Date#getDay()', () => {
    expect(getWeekdayIndex('2026-09-19')).toBe(6);
  });

  it('sexta-feira (2026-09-18) é o índice 5 de Date#getDay()', () => {
    expect(getWeekdayIndex('2026-09-18')).toBe(5);
  });
});

describe('formatDayHeading', () => {
  it('combina nome do dia + DD/MM (ex. "Sexta-feira, 18/09")', () => {
    expect(formatDayHeading('2026-09-18')).toBe('Sexta-feira, 18/09');
  });

  it('domingo: "Domingo, 20/09"', () => {
    expect(formatDayHeading('2026-09-20')).toBe('Domingo, 20/09');
  });

  it('dia e mês de um único dígito ganham zero à esquerda (05/01, nunca 5/1)', () => {
    // 2026-01-05 é uma segunda-feira.
    expect(formatDayHeading('2026-01-05')).toBe('Segunda-feira, 05/01');
  });
});

describe('getWeekWindow', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('7 datas ISO consecutivas, âncora..âncora+6', () => {
    expect(getWeekWindow(new Date(2026, 8, 18))).toEqual([
      '2026-09-18',
      '2026-09-19',
      '2026-09-20',
      '2026-09-21',
      '2026-09-22',
      '2026-09-23',
      '2026-09-24',
    ]);
  });

  it('cruza fronteira de mês/ano: âncora 2026-12-29 -> janela entra em janeiro de 2027', () => {
    expect(getWeekWindow(new Date(2026, 11, 29))).toEqual([
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      '2027-01-04',
    ]);
  });

  it('sem âncora explícita, usa "hoje" (sistema de horário mockado)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-18T12:00:00'));

    expect(getWeekWindow()).toEqual([
      '2026-09-18',
      '2026-09-19',
      '2026-09-20',
      '2026-09-21',
      '2026-09-22',
      '2026-09-23',
      '2026-09-24',
    ]);
  });
});

describe('getTodayISO', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('retorna a data de hoje em ISO local (YYYY-MM-DD)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-18T23:59:00'));

    expect(getTodayISO()).toBe('2026-09-18');
  });

  it('início do dia (00:00) ainda cai no mesmo dia local, nunca desloca para o dia anterior (UTC)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-05T00:00:01'));

    expect(getTodayISO()).toBe('2026-01-05');
  });
});

describe('parseISODateLocal / toISODate', () => {
  it('round-trip idêntico para uma data comum', () => {
    expect(toISODate(parseISODateLocal('2026-09-18'))).toBe('2026-09-18');
  });

  it('ano abaixo de 100 não vira 19xx: "0099-01-01" faz round-trip idêntico', () => {
    expect(parseISODateLocal('0099-01-01').getFullYear()).toBe(99);
    expect(toISODate(parseISODateLocal('0099-01-01'))).toBe('0099-01-01');
  });

  it('data inexistente continua não fazendo round-trip ("2026-02-30" rola para março)', () => {
    expect(toISODate(parseISODateLocal('2026-02-30'))).toBe('2026-03-02');
  });
});

describe('isValidTime', () => {
  it.each(['00:00', '09:30', '12:00', '23:59'])('aceita "%s"', (value) => {
    expect(isValidTime(value)).toBe(true);
  });

  it.each(['', '9:30', '24:00', '12:60', '09:30:15', '09h30', ' 09:30', '09:30 ', 'abc'])('rejeita "%s"', (value) => {
    expect(isValidTime(value)).toBe(false);
  });

  it.each([null, undefined, 930, {}])('rejeita valor que não é string (%s)', (value) => {
    expect(isValidTime(value)).toBe(false);
  });
});

// v2-semana-calendario T1 (SEM-01, SEM-02, SEM-05..07, SEM-11, EDGE-01,
// EDGE-02, ATR-03). Mesma regra do topo do arquivo: todo esperado é um
// literal escrito à mão.

// Troca o fuso do processo durante um teste. O Node relê `process.env.TZ`
// quando ele é atribuído, então `Date` passa a usar o fuso novo na hora.
// O projeto não tem `@types/node` (o `tsc` de `src/` usa só tipos do
// navegador), por isso o acesso tipado via `globalThis`.
const processEnv = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process
  .env;

function useTimeZone(timeZone: string): void {
  const previous = processEnv.TZ;
  processEnv.TZ = timeZone;
  restoreTimeZone = () => {
    if (previous === undefined) {
      delete processEnv.TZ;
    } else {
      processEnv.TZ = previous;
    }
  };
}
let restoreTimeZone: (() => void) | null = null;

describe('getWeekStart (SEM-02)', () => {
  const week: Array<[string, string]> = [
    ['2026-09-14', 'segunda'],
    ['2026-09-15', 'terça'],
    ['2026-09-16', 'quarta'],
    ['2026-09-17', 'quinta'],
    ['2026-09-18', 'sexta'],
    ['2026-09-19', 'sábado'],
    ['2026-09-20', 'domingo'],
  ];

  it.each(week)('%s (%s) pertence à semana que começa na segunda 2026-09-14', (dateISO) => {
    expect(getWeekStart(dateISO)).toBe('2026-09-14');
  });

  it('domingo é o último dia da semana: 2026-09-20 → segunda anterior, nunca a seguinte', () => {
    expect(getWeekStart('2026-09-20')).toBe('2026-09-14');
  });

  it('segunda seguinte ao domingo já é outra semana: 2026-09-21 → 2026-09-21', () => {
    expect(getWeekStart('2026-09-21')).toBe('2026-09-21');
  });

  it('cruza mês: quinta 2026-10-01 → segunda 2026-09-28', () => {
    expect(getWeekStart('2026-10-01')).toBe('2026-09-28');
  });

  it('cruza ano: domingo 2027-01-03 → segunda 2026-12-28', () => {
    expect(getWeekStart('2027-01-03')).toBe('2026-12-28');
  });
});

describe('getCalendarWeek (SEM-01, EDGE-01, EDGE-02, SEM-11)', () => {
  afterEach(() => {
    restoreTimeZone?.();
    restoreTimeZone = null;
  });

  it('7 datas de segunda a domingo, nessa ordem', () => {
    expect(getCalendarWeek('2026-09-14')).toEqual([
      '2026-09-14',
      '2026-09-15',
      '2026-09-16',
      '2026-09-17',
      '2026-09-18',
      '2026-09-19',
      '2026-09-20',
    ]);
  });

  it('virada de mês: semana de 2026-09-28 termina em 2026-10-04', () => {
    expect(getCalendarWeek('2026-09-28')).toEqual([
      '2026-09-28',
      '2026-09-29',
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
      '2026-10-04',
    ]);
  });

  it('virada de ano: semana de 2026-12-28 termina em 2027-01-03', () => {
    expect(getCalendarWeek('2026-12-28')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('ano bissexto: 29/02/2028 aparece entre 28/02 e 01/03 (EDGE-01)', () => {
    expect(getCalendarWeek('2028-02-28')).toEqual([
      '2028-02-28',
      '2028-02-29',
      '2028-03-01',
      '2028-03-02',
      '2028-03-03',
      '2028-03-04',
      '2028-03-05',
    ]);
  });

  it('início do horário de verão (America/New_York, domingo 2026-03-08): 7 dias distintos (EDGE-02)', () => {
    useTimeZone('America/New_York');
    expect(getCalendarWeek('2026-03-02')).toEqual([
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
    ]);
  });

  it('fim do horário de verão (America/New_York, domingo 2026-11-01): 7 dias distintos (EDGE-02)', () => {
    useTimeZone('America/New_York');
    expect(getCalendarWeek('2026-10-26')).toEqual([
      '2026-10-26',
      '2026-10-27',
      '2026-10-28',
      '2026-10-29',
      '2026-10-30',
      '2026-10-31',
      '2026-11-01',
    ]);
  });

  it('meia-noite inexistente em fuso negativo (America/Sao_Paulo, 2018-11-04): sem deslocar dia (EDGE-02, SEM-11)', () => {
    useTimeZone('America/Sao_Paulo');
    expect(getCalendarWeek('2018-10-29')).toEqual([
      '2018-10-29',
      '2018-10-30',
      '2018-10-31',
      '2018-11-01',
      '2018-11-02',
      '2018-11-03',
      '2018-11-04',
    ]);
    expect(getWeekStart('2018-11-04')).toBe('2018-10-29');
    expect(getWeekStart('2018-11-05')).toBe('2018-11-05');
  });

  it('o fuso de teste com DST está mesmo ativo (sanidade do próprio teste)', () => {
    useTimeZone('America/New_York');
    expect(new Date(2026, 2, 8, 12).getTimezoneOffset()).toBe(240);
    expect(new Date(2026, 2, 7, 12).getTimezoneOffset()).toBe(300);
  });
});

describe('addWeeks (NAV-01, NAV-02, NAV-09)', () => {
  it('+1 semana: 2026-09-21 → 2026-09-28', () => {
    expect(addWeeks('2026-09-21', 1)).toBe('2026-09-28');
  });

  it('-1 semana: 2026-09-21 → 2026-09-14', () => {
    expect(addWeeks('2026-09-21', -1)).toBe('2026-09-14');
  });

  it('cruza ano para frente e para trás: 2026-12-28 ±1', () => {
    expect(addWeeks('2026-12-28', 1)).toBe('2027-01-04');
    expect(addWeeks('2027-01-04', -1)).toBe('2026-12-28');
  });

  it('sem limite: +100 semanas a partir de 2026-12-14 → 2028-11-13', () => {
    expect(addWeeks('2026-12-14', 100)).toBe('2028-11-13');
  });

  describe('atravessando a mudança de horário de verão (America/New_York, SEM-11)', () => {
    afterEach(() => {
      restoreTimeZone?.();
      restoreTimeZone = null;
    });

    it('fim do DST: 2026-10-26 +1 → 2026-11-02, sem cair no domingo 2026-11-01', () => {
      useTimeZone('America/New_York');
      expect(addWeeks('2026-10-26', 1)).toBe('2026-11-02');
    });

    it('início do DST: 2026-03-09 -1 → 2026-03-02, sem cair no domingo 2026-03-01', () => {
      useTimeZone('America/New_York');
      expect(addWeeks('2026-03-09', -1)).toBe('2026-03-02');
    });
  });
});

describe('formatWeekRange (SEM-05, SEM-06, SEM-07)', () => {
  it('mesmo mês: "21 – 27 set" (SEM-05)', () => {
    expect(formatWeekRange('2026-09-21')).toBe('21 – 27 set');
  });

  it('meses diferentes no mesmo ano: "28 set – 4 out" (SEM-06)', () => {
    expect(formatWeekRange('2026-09-28')).toBe('28 set – 4 out');
  });

  it('anos diferentes: "28 dez 2026 – 3 jan 2027" (SEM-07)', () => {
    expect(formatWeekRange('2026-12-28')).toBe('28 dez 2026 – 3 jan 2027');
  });

  it('meses abreviados em minúsculas, sem ponto, para os 12 meses', () => {
    // Segundas que começam semanas inteiramente dentro de cada mês de 2026.
    const cases: Array<[string, string]> = [
      ['2026-01-05', '5 – 11 jan'],
      ['2026-02-02', '2 – 8 fev'],
      ['2026-03-02', '2 – 8 mar'],
      ['2026-04-06', '6 – 12 abr'],
      ['2026-05-04', '4 – 10 mai'],
      ['2026-06-01', '1 – 7 jun'],
      ['2026-07-06', '6 – 12 jul'],
      ['2026-08-03', '3 – 9 ago'],
      ['2026-09-07', '7 – 13 set'],
      ['2026-10-05', '5 – 11 out'],
      ['2026-11-02', '2 – 8 nov'],
      ['2026-12-07', '7 – 13 dez'],
    ];
    for (const [start, expected] of cases) {
      expect(formatWeekRange(start)).toBe(expected);
    }
  });
});

describe('formatOverdueSince (ATR-03)', () => {
  it('mesmo ano de hoje: "Atrasada desde 12/12"', () => {
    expect(formatOverdueSince('2026-12-12', '2026-12-14')).toBe('Atrasada desde 12/12');
  });

  it('ano diferente do de hoje: "Atrasada desde 28/12/2025"', () => {
    expect(formatOverdueSince('2025-12-28', '2026-01-14')).toBe('Atrasada desde 28/12/2025');
  });

  it('dia e mês de um dígito ganham zero à esquerda: "Atrasada desde 05/01"', () => {
    expect(formatOverdueSince('2026-01-05', '2026-01-09')).toBe('Atrasada desde 05/01');
  });
});
