import { expect, test, type Page } from '@playwright/test';
import {
  TODAY,
  addDays,
  card,
  column,
  createTask,
  envelope,
  envelopeV3,
  makeTask,
  openApp,
  openCard,
  readEnvelope,
} from './helpers';

const LOAD_ERROR = 'Não foi possível carregar as tarefas salvas — começando do zero.';
const nextButton = (page: Page) => page.getByRole('button', { name: 'Próxima semana' });
const weekLabel = (page: Page, text: string) => page.getByText(text, { exact: true });

test.describe('persistência', () => {
  test('tarefas criadas sobrevivem a recarregar a página, com horário, prioridade e estado', async ({ page }) => {
    await openApp(page);
    await createTask(page, TODAY, 'Persistente', { time: '14:00', priority: 'Média' });
    await column(page, TODAY).getByRole('button', { name: 'Pendente' }).click();

    await page.reload();

    const today = column(page, TODAY);
    await expect(card(today, 'Persistente')).toBeVisible();
    await expect(today.getByText('14:00')).toBeVisible();
    await expect(today.getByRole('button', { name: 'Média' })).toBeVisible();
    await expect(today.getByRole('button', { name: 'Em andamento' })).toBeVisible();
    expect((await readEnvelope(page))?.schemaVersion).toBe(3);
  });

  test('o tema escolhido persiste e é aplicado antes de qualquer interação (sem tema padrão piscando)', async ({
    page,
  }) => {
    await openApp(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.getByRole('button', { name: /tema escuro/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => window.localStorage.getItem('taskflow:theme'))).toBe('dark');
  });
});

test.describe('duas abas abertas ao mesmo tempo', () => {
  test('uma tarefa criada numa aba aparece na outra sem recarregar', async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first);
    await openApp(second);

    await createTask(first, TODAY, 'Veio da outra aba');

    await expect(card(column(second, TODAY), 'Veio da outra aba')).toBeVisible();
  });

  test('a aba desatualizada não sobrescreve o que a outra salvou: ao gravar, ela já tem os dados novos', async ({
    context,
  }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first);
    await openApp(second);

    await createTask(first, TODAY, 'Criada na primeira');
    await expect(card(column(second, TODAY), 'Criada na primeira')).toBeVisible();
    await createTask(second, TODAY, 'Criada na segunda');

    const stored = (await readEnvelope(second))?.tasks.map((t) => t.title).sort();
    expect(stored).toEqual(['Criada na primeira', 'Criada na segunda']);
    await expect(card(column(first, TODAY), 'Criada na segunda')).toBeVisible();
  });

  test('a exclusão numa aba some na outra', async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first);
    await createTask(first, TODAY, 'Efêmera');
    await openApp(second);
    await expect(card(column(second, TODAY), 'Efêmera')).toBeVisible();

    await openCard(column(first, TODAY), 'Efêmera');
    await first.getByRole('dialog').getByRole('button', { name: 'Excluir tarefa' }).click();
    await first.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click();

    await expect(second.getByText('Efêmera')).toHaveCount(0);
  });

  test('o tema trocado numa aba é acompanhado pela outra', async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first);
    await openApp(second);

    await first.getByRole('button', { name: /tema escuro/i }).click();

    await expect(second.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

// v2-semana-calendario: formato v3 (AD-014). Os testes abaixo gravam dados
// crus no storage antes de abrir o app e conferem o storage com `page.evaluate`.
test.describe('migração para o formato v3', () => {
  test('DADOS-01: dados v2 viram v3 sem perder tarefa nem campo, sem marca de atraso, e são regravados', async ({
    page,
  }) => {
    const seeded = [
      makeTask({ id: 'a', title: 'Hoje', time: '09:30', priority: 'high', state: 'in_progress', order: 0 }),
      makeTask({ id: 'b', title: 'Amanhã', date: addDays(TODAY, 1), order: 0 }),
      makeTask({ id: 'c', title: 'Feita no passado', date: '2026-09-10', state: 'done', priority: 'low', order: 0 }),
    ];
    // Fixture v2 de verdade: sem o campo `overdueSince`.
    const v2Tasks = seeded.map(({ overdueSince: _omitted, ...rest }) => rest);
    await openApp(page, { rawTasks: JSON.stringify({ schemaVersion: 2, tasks: v2Tasks }) });

    await expect(card(column(page, TODAY), 'Hoje')).toBeVisible();
    await expect(page.getByText('Atrasada desde')).toHaveCount(0);

    expect(await readEnvelope(page)).toEqual({ schemaVersion: 3, tasks: seeded });
  });

  test('DADOS-02: dados v1 viram v3 sem perder tarefa, com as datas da migração v1, e são regravados', async ({
    page,
  }) => {
    await openApp(page, {
      rawTasks: JSON.stringify({
        schemaVersion: 1,
        tasks: [
          { id: 'a', title: 'V1 sexta', day: 'fri', state: 'pending', priority: 'high', order: 4 },
          { id: 'b', title: 'V1 sábado', day: 'sat', state: 'done', priority: null, order: 9 },
        ],
      }),
    });

    await expect(card(column(page, '2026-09-18'), 'V1 sexta')).toBeVisible();
    await expect(card(column(page, '2026-09-19'), 'V1 sábado')).toBeVisible();
    await expect(page.getByText(LOAD_ERROR)).toHaveCount(0);

    const stored = await readEnvelope(page);
    expect(stored?.schemaVersion).toBe(3);
    expect(stored?.tasks).toEqual([
      expect.objectContaining({ id: 'a', date: '2026-09-18', state: 'pending', priority: 'high', order: 0, overdueSince: null }),
      expect.objectContaining({ id: 'b', date: '2026-09-19', state: 'done', priority: null, order: 0, overdueSince: null }),
    ]);
  });

  for (const [name, raw] of [
    ['schemaVersion 0', JSON.stringify({ schemaVersion: 0, tasks: [] })],
    ['schemaVersion 4', JSON.stringify({ schemaVersion: 4, tasks: [] })],
    ['schemaVersion ausente', JSON.stringify({ tasks: [] })],
    ['item ilegível em v3 (estado inválido)', envelopeV3([{ ...makeTask({ id: 'x', title: 'X' }), state: 'feito' as 'done' }])],
  ] as const) {
    test(`DADOS-03: ${name} → começa vazio com o aviso de falha de carregamento, sem quebrar`, async ({ page }) => {
      await openApp(page, { rawTasks: raw });

      await expect(page.getByText(LOAD_ERROR)).toBeVisible();
      await expect(page.getByText('Nenhuma tarefa')).toHaveCount(7);
    });
  }
});

test.describe('marca "Atrasada desde"', () => {
  const overdueSeed = envelope([
    makeTask({ id: 'o', title: 'Esqueci', date: '2026-09-15', time: '10:00' }),
    makeTask({ id: 'p', title: 'Do ano passado', date: '2025-12-28' }),
  ]);

  test('ATR-01, ATR-03: o rollover grava a data de origem e o card mostra "Atrasada desde DD/MM" (com ano quando difere)', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: overdueSeed });

    const today = column(page, TODAY);
    // Texto visível e nome acessível do card trazem a marca.
    await expect(today.getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();
    await expect(today.getByText('Atrasada desde 28/12/2025', { exact: true })).toBeVisible();
    await expect(card(today, 'Esqueci')).toHaveAccessibleName(/atrasada desde 15\/09/i);

    const stored = await readEnvelope(page);
    expect(stored?.schemaVersion).toBe(3);
    const byId = Object.fromEntries((stored?.tasks ?? []).map((t) => [t.id, t]));
    expect(byId.o).toMatchObject({ date: TODAY, overdueSince: '2026-09-15', time: '10:00' });
    expect(byId.p).toMatchObject({ date: TODAY, overdueSince: '2025-12-28' });
  });

  test('ATR-03: a marca sobrevive a recarregar a página', async ({ page }) => {
    await openApp(page, { rawTasks: overdueSeed });
    await expect(column(page, TODAY).getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();

    await page.reload();

    await expect(column(page, TODAY).getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();
    expect((await readEnvelope(page))?.tasks.find((t) => t.id === 'o')).toMatchObject({ overdueSince: '2026-09-15' });
  });

  test('ATR-04: concluir a tarefa atrasada remove a marca da tela e do storage', async ({ page }) => {
    await openApp(page, { rawTasks: overdueSeed });
    const row = column(page, TODAY).getByRole('listitem').filter({ hasText: 'Esqueci' });
    await expect(row.getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();

    await row.getByRole('button', { name: 'Pendente' }).click();
    await row.getByRole('button', { name: 'Em andamento' }).click();

    await expect(row.getByRole('button', { name: 'Concluída' })).toBeVisible();
    await expect(row.getByText('Atrasada desde')).toHaveCount(0);
    expect((await readEnvelope(page))?.tasks.find((t) => t.id === 'o')).toMatchObject({
      state: 'done',
      date: TODAY,
      overdueSince: null,
    });
  });
});

test.describe('tarefa sem data (DADOS-05)', () => {
  const noDateSeed = JSON.stringify({
    schemaVersion: 3,
    tasks: [
      { ...makeTask({ id: 'n', title: 'Sem data', order: 3, priority: 'low' }), date: null },
      makeTask({ id: 'h', title: 'Com data' }),
    ],
  });

  test('carrega sem erro, não aparece em nenhuma semana nem entra no contador, e não rola', async ({ page }) => {
    await openApp(page, { rawTasks: noDateSeed });

    await expect(page.getByText(LOAD_ERROR)).toHaveCount(0);
    await expect(page.getByText('Sem data', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Semana 0/1', { exact: true })).toBeVisible();
    await nextButton(page).click();
    await expect(page.getByText('Sem data', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Semana 0/0', { exact: true })).toBeVisible();

    const stored = await readEnvelope(page);
    expect(stored?.tasks.find((t) => t.id === 'n')).toMatchObject({ date: null, overdueSince: null, order: 3 });
  });

  test('continua gravada, intacta, depois de outra ação gravar', async ({ page }) => {
    await openApp(page, { rawTasks: noDateSeed });

    await createTask(page, TODAY, 'Nova');

    const stored = await readEnvelope(page);
    expect(stored?.schemaVersion).toBe(3);
    expect(stored?.tasks.find((t) => t.id === 'n')).toEqual({
      ...makeTask({ id: 'n', title: 'Sem data', order: 3, priority: 'low' }),
      date: null,
    });
    expect(stored?.tasks).toHaveLength(3);
  });
});

test.describe('sincronização entre abas (formato v3)', () => {
  test('DADOS-06: a outra aba adota tarefas v3 com a marca de atraso', async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first);
    await openApp(second);

    await first.evaluate((raw) => window.localStorage.setItem('taskflow:tasks', raw), envelopeV3([
      makeTask({ id: 'm', title: 'Com marca', overdueSince: '2026-09-15' }),
    ]));

    await expect(card(column(second, TODAY), 'Com marca')).toBeVisible();
    await expect(column(second, TODAY).getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();
  });

  test('DADOS-06: um v3 inválido (marca não anterior à data) não é adotado pela outra aba', async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first);
    await openApp(second);
    await createTask(first, TODAY, 'Válida');
    await expect(card(column(second, TODAY), 'Válida')).toBeVisible();

    await first.evaluate((raw) => window.localStorage.setItem('taskflow:tasks', raw), envelopeV3([
      makeTask({ id: 'z', title: 'Inválida', overdueSince: TODAY }),
    ]));

    // A aba continua com o que tinha; nada some nem aparece, e sem aviso de erro.
    await expect(card(column(second, TODAY), 'Válida')).toBeVisible();
    await expect(second.getByText('Inválida')).toHaveCount(0);
    await expect(second.getByText(LOAD_ERROR)).toHaveCount(0);
  });

  test('NAV-10, EDGE-04: cada aba mantém a própria semana visível ao sincronizar as tarefas', async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first);
    await openApp(second);
    await nextButton(second).click();
    await nextButton(second).click();
    await expect(weekLabel(second, '28 set – 4 out')).toBeVisible();

    await createTask(first, TODAY, 'Criada na primeira');

    // A segunda aba adotou as tarefas e continua na semana em que estava.
    await expect(weekLabel(second, '28 set – 4 out')).toBeVisible();
    await expect(weekLabel(first, '14 – 20 set')).toBeVisible();
    expect((await readEnvelope(second))?.tasks.map((t) => t.title)).toEqual(['Criada na primeira']);
    await second.getByRole('button', { name: 'Voltar para hoje' }).click();
    await expect(card(column(second, TODAY), 'Criada na primeira')).toBeVisible();

    // E o caminho inverso: criar na semana que só a segunda aba está vendo.
    await nextButton(second).click();
    await nextButton(second).click();
    await createTask(second, '2026-09-29', 'Criada na segunda');
    await expect(weekLabel(first, '14 – 20 set')).toBeVisible();
    await expect(first.getByText('Criada na segunda')).toHaveCount(0);
    await nextButton(first).click();
    await nextButton(first).click();
    await expect(card(column(first, '2026-09-29'), 'Criada na segunda')).toBeVisible();
  });
});
