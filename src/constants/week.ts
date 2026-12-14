// Substitui `src/constants/days.ts` (Story 5.1): a semana deixa de ser 7
// dias-da-semana abstratos (`DayOfWeek`, fixos Segunda->Domingo) e passa a
// ser uma janela dinâmica de 7 datas reais, `hoje..hoje+6`. `getWeekWindow()`
// é pura e não guarda estado: quem a mantém atual é `WeekView`, que guarda o
// resultado em estado React e o recalcula pelo timer de ~60s quando a data
// muda (Story 5.3, AD-10).
//
// Datas são sempre strings ISO (`'YYYY-MM-DD'`) em horário LOCAL — nunca
// `date.toISOString()` (UTC) nem `new Date(iso)` para reconstruir uma data a
// partir de uma dessas strings (`new Date('YYYY-MM-DD')` do JS nativo
// interpreta a string como meia-noite UTC, o que desloca um dia para trás em
// fusos horários negativos). `toISODate`/`parseISODateLocal` abaixo são a
// única via de conversão entre `Date` e essas strings neste módulo — todo o
// resto do arquivo (e `migrateFromV1` em `tasksStorage.ts`, que reaproveita
// `getWeekdayIndex`) passa só por elas.
const WEEKDAY_LABELS: readonly string[] = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

// Exportadas (além de uso interno) para `tasksStorage.ts` reaproveitar no
// round-trip de validação de calendário (`isValidTask`/`isValidTaskV1`): uma
// string como `'2026-02-30'` bate `ISO_DATE_PATTERN` (lexicamente válida),
// mas `parseISODateLocal` + `toISODate` não voltam à mesma string (`Date`
// normaliza o overflow para o dia seguinte), o que expõe a
// inconsistência sem precisar de outra lib de datas.
export function toISODate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  return `${year}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// `new Date(year, ...)` trata anos 0..99 como 1900..1999 — `setFullYear`
// não, então `'0099-01-01'` faz o round-trip idêntico em vez de virar
// `'1999-01-01'` (o que faria `isValidTask` descartar o array inteiro).
export function parseISODateLocal(dateISO: string): Date {
  const [year, month, day] = dateISO.split('-').map(Number);
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month - 1, day);
  return date;
}

// Data de hoje em ISO local (`'YYYY-MM-DD'`) — âncora padrão de
// `getWeekWindow()` e base do destaque "hoje" em `WeekView`.
export function getTodayISO(): string {
  return toISODate(new Date());
}

// 7 datas ISO consecutivas, `anchor..anchor+6` (âncora padrão: hoje). Nunca
// `DAYS_OF_WEEK` estático — a ordem de exibição das 7 colunas é sempre esta
// janela, recalculada a cada chamada (sem cache/memoização própria).
export function getWeekWindow(anchor: Date = new Date()): string[] {
  const window: string[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const day = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + offset);
    window.push(toISODate(day));
  }
  return window;
}

// Índice de `Date#getDay()` (0=domingo..6=sábado) de uma data ISO — extraído
// para ser a única via de "qual dia-da-semana é esta data ISO", reaproveitado
// tanto por `getWeekdayLabel`/`formatDayHeading` abaixo quanto por
// `migrateFromV1` (`tasksStorage.ts`, mapeia `DayOfWeek` salvo em v1 para a
// data real correspondente dentro da janela).
export function getWeekdayIndex(dateISO: string): number {
  return parseISODateLocal(dateISO).getDay();
}

// Nome do dia-da-semana por extenso (ex. "Sexta-feira") de uma data ISO —
// mesmos rótulos em português que `DAY_LABELS` tinha em `days.ts` (deletado
// nesta história), agora derivados da data real em vez de uma chave
// `DayOfWeek` fixa.
export function getWeekdayLabel(dateISO: string): string {
  return WEEKDAY_LABELS[getWeekdayIndex(dateISO)];
}

// Cabeçalho de coluna/Dia no Modal (ex. "Sexta-feira, 18/09") — nome do
// dia-da-semana + `DD/MM` da data real, usado por `DayColumn`/`TaskModal`
// (Boundaries: "DayColumn/TaskCard exibem a data real formatada junto ao
// nome do dia da semana").
export function formatDayHeading(dateISO: string): string {
  const date = parseISODateLocal(dateISO);
  return `${getWeekdayLabel(dateISO)}, ${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
}

// `'HH:mm'` 24h — o formato que `<input type="time">` devolve e que
// `sortTasksInDay` assume ao comparar Horários lexicograficamente. Uma única
// definição, usada tanto na leitura (`isValidTask` em `tasksStorage.ts`) quanto
// na escrita (`useTaskActions`): o que o app grava é exatamente o que ele
// aceita ler de volta. Se as duas pontas divergissem, um horário gravado que
// a leitura rejeita faria o app descartar TODAS as tarefas no próximo
// carregamento.
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

// v2-semana-calendario (AD-013): semana de calendário segunda → domingo.
// Toda a aritmética passa por `parseISODateLocal`/`toISODate` e `setDate`,
// que somam dias de calendário. Assim a mudança de horário de verão (dia de
// 23 ou 25 h, ou meia-noite inexistente) não desloca nenhuma data.
const MONTH_ABBREVIATIONS: readonly string[] = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

function addDaysISO(dateISO: string, days: number): string {
  const date = parseISODateLocal(dateISO);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

// Segunda-feira da semana que contém a data. Domingo é o último dia da
// semana, então volta 6 dias (SEM-02).
export function getWeekStart(dateISO: string): string {
  const daysSinceMonday = (getWeekdayIndex(dateISO) + 6) % 7;
  return addDaysISO(dateISO, -daysSinceMonday);
}

// As 7 datas da semana, segunda → domingo, a partir da segunda dada.
export function getCalendarWeek(weekStartISO: string): string[] {
  const days: string[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    days.push(addDaysISO(weekStartISO, offset));
  }
  return days;
}

export function addWeeks(weekStartISO: string, weeks: number): string {
  return addDaysISO(weekStartISO, weeks * 7);
}

// "21 – 27 set", "28 set – 4 out" ou "28 dez 2026 – 3 jan 2027": o ano só
// aparece quando a semana cruza a virada do ano (SEM-05..07).
export function formatWeekRange(weekStartISO: string): string {
  const start = parseISODateLocal(weekStartISO);
  const end = parseISODateLocal(addDaysISO(weekStartISO, 6));
  const startMonth = MONTH_ABBREVIATIONS[start.getMonth()];
  const endMonth = MONTH_ABBREVIATIONS[end.getMonth()];

  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.getDate()} ${startMonth} ${start.getFullYear()} – ${end.getDate()} ${endMonth} ${end.getFullYear()}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth}`;
  }
  return `${start.getDate()} – ${end.getDate()} ${endMonth}`;
}

// "Atrasada desde 12/12", com "/AAAA" quando o ano difere do de hoje (ATR-03).
export function formatOverdueSince(sinceISO: string, todayISO: string): string {
  const since = parseISODateLocal(sinceISO);
  const dayMonth = `${pad2(since.getDate())}/${pad2(since.getMonth() + 1)}`;
  if (since.getFullYear() !== parseISODateLocal(todayISO).getFullYear()) {
    return `Atrasada desde ${dayMonth}/${since.getFullYear()}`;
  }
  return `Atrasada desde ${dayMonth}`;
}
