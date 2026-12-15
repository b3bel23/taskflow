import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { formatDayHeading } from './constants/week';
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

  // v2-semana-calendario T11. Relógio fixo na quarta 2026-09-16: a semana
  // atual vai de segunda 14 a domingo 20.
  describe('navegação de semana e contador no cabeçalho', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-09-16T12:00:00'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function seed(tasks: { id: string; title: string; date: string; state?: string; order?: number }[]) {
      window.localStorage.setItem(
        TASKS_STORAGE_KEY,
        JSON.stringify({
          schemaVersion: 3,
          tasks: tasks.map((t, index) => ({
            id: t.id,
            title: t.title,
            date: t.date,
            time: null,
            state: t.state ?? 'pending',
            priority: null,
            order: t.order ?? index,
            overdueSince: null,
          })),
        }),
      );
    }

    function dayColumn(date: string): HTMLElement {
      return screen.getByRole('heading', { name: formatDayHeading(date) }).closest('section') as HTMLElement;
    }

    it('NAV-01/02/03: › mostra a semana seguinte, ‹ a anterior e "Voltar para hoje" retorna à atual', () => {
      render(<App />);
      expect(screen.getByText('14 – 20 set')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
      expect(screen.getByText('21 – 27 set')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Voltar para hoje' }));
      expect(screen.getByText('14 – 20 set')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }));
      expect(screen.getByText('7 – 13 set')).toBeTruthy();
    });

    it('CONT-01/04: o contador mostra concluídas/total da semana visível e "Semana 0/0" numa semana vazia', () => {
      seed([
        { id: 'a', title: 'A', date: '2026-09-17', state: 'done' },
        { id: 'b', title: 'B', date: '2026-09-18' },
        { id: 'c', title: 'C', date: '2026-09-19' },
      ]);
      render(<App />);

      expect(screen.getByLabelText('1 de 3 tarefas concluídas nesta semana').textContent).toBe('Semana 1/3');

      fireEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
      expect(screen.getByLabelText('0 de 0 tarefas concluídas nesta semana').textContent).toBe('Semana 0/0');
    });

    it('NAV-10/EDGE-04: tarefas gravadas por outra aba são adotadas e a semana visível continua a mesma', () => {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
      expect(screen.getByText('21 – 27 set')).toBeTruthy();

      act(() => {
        seed([{ id: 'x', title: 'Vinda da outra aba', date: '2026-09-23' }]);
        window.dispatchEvent(new StorageEvent('storage', { key: TASKS_STORAGE_KEY }));
      });

      expect(screen.getByText('21 – 27 set')).toBeTruthy();
      expect(within(dayColumn('2026-09-23')).getByText('Vinda da outra aba')).toBeTruthy();
      expect(screen.getByLabelText('0 de 1 tarefas concluídas nesta semana')).toBeTruthy();
    });

    it('CONT-03: criar, concluir, mover para fora da semana e excluir atualizam o contador', () => {
      seed([
        { id: 'a', title: 'A', date: '2026-09-17', state: 'done' },
        { id: 'b', title: 'B', date: '2026-09-18' },
        { id: 'c', title: 'C', date: '2026-09-19' },
      ]);
      render(<App />);

      // criar: 1/3 -> 1/4
      fireEvent.click(within(dayColumn('2026-09-17')).getByRole('button', { name: '+ Adicionar tarefa' }));
      fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Nova' } });
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar tarefa' }));
      expect(screen.getByLabelText('1 de 4 tarefas concluídas nesta semana').textContent).toBe('Semana 1/4');

      // concluir B (pendente -> em andamento -> concluída): 1/4 -> 2/4
      const columnB = dayColumn('2026-09-18');
      fireEvent.click(within(columnB).getByRole('button', { name: 'Pendente' }));
      fireEvent.click(within(columnB).getByRole('button', { name: 'Em andamento' }));
      expect(screen.getByLabelText('2 de 4 tarefas concluídas nesta semana').textContent).toBe('Semana 2/4');

      // mover C para 21/09 (fora da semana visível 14–20): 2/4 -> 2/3
      fireEvent.click(within(dayColumn('2026-09-19')).getByText('C'));
      fireEvent.change(screen.getByLabelText('Dia'), { target: { value: '2026-09-21' } });
      fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
      expect(screen.getByLabelText('2 de 3 tarefas concluídas nesta semana').textContent).toBe('Semana 2/3');

      // excluir a concluída A: 2/3 -> 1/2
      fireEvent.click(within(dayColumn('2026-09-17')).getByText('A'));
      fireEvent.click(screen.getByRole('button', { name: 'Excluir tarefa' }));
      fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
      expect(screen.getByLabelText('1 de 2 tarefas concluídas nesta semana').textContent).toBe('Semana 1/2');
    });

    it('CONT-03: mover uma tarefa de outra semana para dentro da semana visível atualiza o contador das duas semanas', () => {
      seed([
        { id: 'y', title: 'Y', date: '2026-09-17' },
        { id: 'x', title: 'X', date: '2026-09-21' },
      ]);
      render(<App />);
      expect(screen.getByLabelText('0 de 1 tarefas concluídas nesta semana').textContent).toBe('Semana 0/1');

      // Na semana seguinte (21–27 set), X é a única tarefa: 0/1.
      fireEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
      expect(screen.getByLabelText('0 de 1 tarefas concluídas nesta semana').textContent).toBe('Semana 0/1');

      // Move X para 19/09 pelo modal: sai da semana seguinte (0/1 -> 0/0)...
      fireEvent.click(within(dayColumn('2026-09-21')).getByText('X'));
      fireEvent.change(screen.getByLabelText('Dia'), { target: { value: '2026-09-19' } });
      fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
      expect(screen.getByLabelText('0 de 0 tarefas concluídas nesta semana').textContent).toBe('Semana 0/0');

      // ...e entra na semana atual (0/1 -> 0/2).
      fireEvent.click(screen.getByRole('button', { name: 'Voltar para hoje' }));
      expect(screen.getByLabelText('0 de 2 tarefas concluídas nesta semana').textContent).toBe('Semana 0/2');
      expect(within(dayColumn('2026-09-19')).getByText('X')).toBeTruthy();
    });
  });
});
