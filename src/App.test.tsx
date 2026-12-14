import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { TASKS_STORAGE_KEY } from './storage/tasksStorage';
import { THEME_STORAGE_KEY } from './storage/themeStorage';

function cleanRootTheme() {
  delete document.documentElement.dataset.theme;
}

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    cleanRootTheme();
  });

  afterEach(() => {
    cleanRootTheme();
  });

  it('compõe Header e WeekView com o Cabeçalho fora da grade de dias', () => {
    render(<App />);

    const header = screen.getByRole('banner');
    const main = screen.getByRole('main');

    expect(main.contains(header)).toBe(false);
  });

  it('sempre exibe o aviso estático de dados locais, mesmo sem nenhum dado salvo', () => {
    render(<App />);

    expect(
      screen.getByText('Os dados ficam salvos apenas neste navegador/computador.'),
    ).toBeTruthy();
    expect(
      screen.queryByText('Não foi possível carregar as tarefas salvas — começando do zero.'),
    ).toBeNull();
  });

  it('dado corrompido: app nunca trava, cai no estado vazio e mostra o aviso de erro uma vez', () => {
    window.localStorage.setItem(TASKS_STORAGE_KEY, '{not valid json');

    expect(() => render(<App />)).not.toThrow();
    expect(
      screen.getByText('Não foi possível carregar as tarefas salvas — começando do zero.'),
    ).toBeTruthy();
    // A Coluna do Dia continua "Nenhuma tarefa" — nunca uma tela de erro.
    expect(screen.getAllByText('Nenhuma tarefa')).toHaveLength(7);
  });

  it('primeiro uso: sem chave de tema salva, aplica "light" já na primeira renderização, nunca via prefers-color-scheme', () => {
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button', { name: 'Mudar para tema escuro' })).toBeTruthy();
  });

  it('reabertura: tema salvo é aplicado imediatamente ao inicializar, sem piscar o tema padrão antes', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    render(<App />);

    // Sem `useEffect`/segundo render para "corrigir" o tema — já nasce correto.
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Mudar para tema claro' })).toBeTruthy();
  });

  it('clique no Alternador de Tema muda o tema instantaneamente e persiste como string crua', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mudar para tema escuro' }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    // Fechar e reabrir (remount): o último tema escolhido continua aplicado.
    cleanRootTheme();
    const { unmount } = render(<App />);
    expect(document.documentElement.dataset.theme).toBe('dark');
    unmount();
  });

  it('tema é independente de tarefas: dado de tarefas corrompido não afeta o tema salvo', () => {
    window.localStorage.setItem(TASKS_STORAGE_KEY, '{not valid json');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    render(<App />);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      screen.getByText('Não foi possível carregar as tarefas salvas — começando do zero.'),
    ).toBeTruthy();
  });

  // DADOS-03/DADOS-04: dado ilegível nunca é sobrescrito só por abrir o app.
  // Carga, rollover ao montar e o timer de virada de dia não podem gravar a
  // chave de tarefas; o dado original fica byte a byte até a pessoa agir.
  it.each([
    ['JSON inválido', '{not valid json'],
    [
      'v3 sem o campo overdueSince',
      JSON.stringify({
        schemaVersion: 3,
        tasks: [
          { id: 't1', title: 'A', date: '2026-09-10', time: null, state: 'pending', priority: 'high', order: 0 },
        ],
      }),
    ],
    ['schemaVersion desconhecido', JSON.stringify({ schemaVersion: 999, tasks: [] })],
  ])('DADOS-03/04: dado ilegível (%s) mostra o aviso e nunca é sobrescrito ao abrir o app', (_label, raw) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-18T12:00:00'));
    try {
      window.localStorage.setItem(TASKS_STORAGE_KEY, raw);
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

      render(<App />);
      expect(
        screen.getByText('Não foi possível carregar as tarefas salvas — começando do zero.'),
      ).toBeTruthy();

      // Passa da meia-noite com o app aberto: o timer de virada de dia roda.
      act(() => {
        vi.advanceTimersByTime(13 * 60 * 60 * 1000);
      });

      const taskWrites = setItemSpy.mock.calls.filter(([key]) => key === TASKS_STORAGE_KEY);
      expect(taskWrites).toHaveLength(0);
      expect(window.localStorage.getItem(TASKS_STORAGE_KEY)).toBe(raw);
    } finally {
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  });
});
