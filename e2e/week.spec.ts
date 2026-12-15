import { expect, test, type Page } from '@playwright/test';
import {
  TODAY,
  addDays,
  card,
  column,
  createTask,
  dayLabel,
  envelopeV3,
  makeTask,
  openApp,
  openCard,
  readEnvelope,
  readTasks,
  titlesIn,
  weekDays,
} from './helpers';

// v2-semana-calendario: a tela mostra a semana de calendário seg-dom (AD-013),
// não mais "hoje + 6". O relógio fixo é a sexta 18/09/2026, então a semana
// atual vai de 14/09 a 20/09 e o rótulo é "14 – 20 set".
const WEEK = weekDays(TODAY);
const CURRENT_LABEL = '14 – 20 set';

const prevButton = (page: Page) => page.getByRole('button', { name: 'Semana anterior' });
const nextButton = (page: Page) => page.getByRole('button', { name: 'Próxima semana' });
const todayButton = (page: Page) => page.getByRole('button', { name: 'Voltar para hoje' });
const weekLabel = (page: Page, text: string) => page.getByText(text, { exact: true });
const announcement = (page: Page) => page.locator('p[aria-live="polite"]');
const headings = (page: Page) => page.getByRole('heading', { level: 2 });

async function expectWeek(page: Page, days: string[]): Promise<void> {
  await expect(headings(page)).toHaveText(days.map(dayLabel));
}

test.describe('semana de calendário seg-dom', () => {
  test('SEM-01: ao abrir mostra os 7 dias seg → dom com nome e data, e dias vazios sinalizados', async ({ page }) => {
    await openApp(page);

    await expectWeek(page, WEEK);
    expect(WEEK[0]).toBe('2026-09-14');
    expect(WEEK[6]).toBe('2026-09-20');
    await expect(headings(page).first()).toHaveText('Segunda-feira, 14/09');
    await expect(headings(page).last()).toHaveText('Domingo, 20/09');
    await expect(page.getByText('Nenhuma tarefa')).toHaveCount(7);
  });

  test('SEM-02: com hoje no domingo a semana vai da segunda anterior até hoje, com hoje na última coluna', async ({
    page,
  }) => {
    await openApp(page, { now: '2026-09-20T12:00:00-03:00' });

    await expectWeek(page, WEEK);
    await expect(headings(page).first()).toHaveText(dayLabel('2026-09-14'));
    await expect(headings(page).last()).toHaveText(dayLabel('2026-09-20'));
    await expect(column(page, '2026-09-20')).toHaveAttribute('aria-current', 'date');
    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
  });

  test('SEM-03: na semana atual só o dia de hoje fica destacado', async ({ page }) => {
    await openApp(page);

    await expect(column(page, TODAY)).toHaveAttribute('aria-current', 'date');
    await expect(page.locator('section[aria-current="date"]')).toHaveCount(1);
  });

  test('SEM-04: em outra semana nenhum dia fica destacado como hoje', async ({ page }) => {
    await openApp(page);

    await nextButton(page).click();
    await expect(page.locator('section[aria-current="date"]')).toHaveCount(0);
    await todayButton(page).click();
    await prevButton(page).click();
    await expect(page.locator('section[aria-current="date"]')).toHaveCount(0);
  });

  test('SEM-05: semana dentro de um mês mostra "21 – 27 set"', async ({ page }) => {
    await openApp(page);

    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
    await nextButton(page).click();
    await expect(weekLabel(page, '21 – 27 set')).toBeVisible();
  });

  test('SEM-06: semana que cruza dois meses do mesmo ano mostra "28 set – 4 out"', async ({ page }) => {
    await openApp(page);

    await nextButton(page).click();
    await nextButton(page).click();

    await expect(weekLabel(page, '28 set – 4 out')).toBeVisible();
    await expectWeek(page, weekDays('2026-09-28'));
  });

  test('SEM-07: semana que cruza dois anos mostra "28 dez 2026 – 3 jan 2027"', async ({ page }) => {
    await openApp(page, { now: '2026-12-29T12:00:00-03:00' });

    await expect(weekLabel(page, '28 dez 2026 – 3 jan 2027')).toBeVisible();
    await expectWeek(page, weekDays('2026-12-29'));
    await expect(headings(page).last()).toHaveText(dayLabel('2027-01-03'));
  });

  test('SEM-08: com o app aberto, o destaque de hoje anda para o novo dia da mesma semana em até 60 s', async ({
    page,
  }) => {
    await openApp(page, { now: '2026-09-14T23:59:30-03:00' });
    await expect(column(page, '2026-09-14')).toHaveAttribute('aria-current', 'date');

    await page.clock.fastForward('01:00');

    await expect(column(page, '2026-09-15')).toHaveAttribute('aria-current', 'date');
    await expect(page.locator('section[aria-current="date"]')).toHaveCount(1);
    await expectWeek(page, WEEK);
    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
  });

  test('SEM-09: vendo a semana atual, a virada de domingo para segunda mostra a nova semana atual', async ({
    page,
  }) => {
    await openApp(page, { now: '2026-09-20T23:59:30-03:00' });
    await expectWeek(page, WEEK);

    await page.clock.fastForward('01:00');

    await expectWeek(page, weekDays('2026-09-21'));
    await expect(weekLabel(page, '21 – 27 set')).toBeVisible();
    await expect(column(page, '2026-09-21')).toHaveAttribute('aria-current', 'date');
    // O acompanhamento automático não é navegação: nada é anunciado.
    await expect(announcement(page)).toHaveText('');
  });

  test('SEM-10: vendo outra semana, a virada de domingo para segunda não muda a semana visível', async ({ page }) => {
    await openApp(page, { now: '2026-09-20T23:59:30-03:00' });
    await prevButton(page).click();
    await expectWeek(page, weekDays('2026-09-07'));

    await page.clock.fastForward('01:00');

    await expectWeek(page, weekDays('2026-09-07'));
    await expect(weekLabel(page, '7 – 13 set')).toBeVisible();
    // "Voltar para hoje" leva para a NOVA semana atual.
    await todayButton(page).click();
    await expectWeek(page, weekDays('2026-09-21'));
    await expect(column(page, '2026-09-21')).toHaveAttribute('aria-current', 'date');
  });

  test.describe('SEM-11: horário local em fuso a oeste de UTC (Los Angeles)', () => {
    test.use({ timezoneId: 'America/Los_Angeles' });

    test('domingo 23:30 lá (já segunda em UTC) ainda é domingo, última coluna da semana', async ({ page }) => {
      await openApp(page, { now: '2026-09-20T23:30:00-07:00' });

      await expectWeek(page, WEEK);
      await expect(column(page, '2026-09-20')).toHaveAttribute('aria-current', 'date');
      await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
    });
  });

  test('EDGE-01: a semana atual com 29/02 de ano bissexto mostra 29/02 entre 28/02 e 01/03', async ({ page }) => {
    await openApp(page, { now: '2028-02-29T12:00:00-03:00' });

    await expectWeek(page, ['2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02', '2028-03-03', '2028-03-04', '2028-03-05']);
    await expect(headings(page).nth(1)).toHaveText('Terça-feira, 29/02');
    await expect(weekLabel(page, '28 fev – 5 mar')).toBeVisible();
  });

  test.describe('EDGE-02: mudança de horário de verão dentro da semana (Nova York)', () => {
    test.use({ timezoneId: 'America/New_York' });

    test('fim do horário de verão (domingo de 25h): 7 dias distintos, seg → dom', async ({ page }) => {
      await openApp(page, { now: '2026-11-01T12:00:00-05:00' });

      await expectWeek(page, weekDays('2026-11-01'));
      await expect(headings(page).first()).toHaveText(dayLabel('2026-10-26'));
      await expect(headings(page).last()).toHaveText(dayLabel('2026-11-01'));
      await expect(column(page, '2026-11-01')).toHaveAttribute('aria-current', 'date');
    });

    test('início do horário de verão (domingo de 23h): 7 dias distintos, seg → dom', async ({ page }) => {
      await openApp(page, { now: '2026-03-08T12:00:00-04:00' });

      await expectWeek(page, weekDays('2026-03-08'));
      await expect(headings(page).first()).toHaveText(dayLabel('2026-03-02'));
      await expect(headings(page).last()).toHaveText(dayLabel('2026-03-08'));
    });
  });

  test('EDGE-03: relógio que volta para a semana anterior vira o novo "hoje" em até 60 s, sem mover tarefas', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Fica onde está' })]) });
    await expect(column(page, TODAY)).toHaveAttribute('aria-current', 'date');

    await page.clock.setSystemTime(new Date('2026-09-10T12:00:00-03:00'));
    await page.clock.fastForward('01:00');

    await expectWeek(page, weekDays('2026-09-10'));
    await expect(column(page, '2026-09-10')).toHaveAttribute('aria-current', 'date');
    await expect(weekLabel(page, '7 – 13 set')).toBeVisible();
    // Nenhuma tarefa foi para o futuro nem para o passado.
    expect(await readTasks(page)).toMatchObject([{ id: 'a', date: TODAY }]);
  });
});

test.describe('navegação entre semanas', () => {
  test('NAV-01, NAV-02, NAV-03: ‹ vai à semana anterior, › à seguinte e "Voltar para hoje" à atual', async ({
    page,
  }) => {
    await openApp(page);

    await prevButton(page).click();
    await expectWeek(page, weekDays('2026-09-07'));
    await expect(weekLabel(page, '7 – 13 set')).toBeVisible();

    await nextButton(page).click();
    await nextButton(page).click();
    await expectWeek(page, weekDays('2026-09-21'));
    await expect(weekLabel(page, '21 – 27 set')).toBeVisible();

    await todayButton(page).click();
    await expectWeek(page, WEEK);
    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
    await expect(column(page, TODAY)).toHaveAttribute('aria-current', 'date');
  });

  test('NAV-04: na semana atual "Voltar para hoje" fica visível, com aria-disabled, focável e sem efeito', async ({
    page,
  }) => {
    await openApp(page);

    await expect(todayButton(page)).toBeVisible();
    await expect(todayButton(page)).toHaveAttribute('aria-disabled', 'true');
    await todayButton(page).focus();
    await expect(todayButton(page)).toBeFocused();
    // O Playwright trata aria-disabled como "não habilitado": `force` clica assim mesmo.
    await todayButton(page).click({ force: true });
    await page.keyboard.press('Enter');

    await expectWeek(page, WEEK);
    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
    await expect(announcement(page)).toHaveText('');

    // Fora da semana atual o botão volta a funcionar (sem aria-disabled).
    await nextButton(page).click();
    await expect(todayButton(page)).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('NAV-05: os três controles são alcançáveis por Tab e ativáveis por Enter e Espaço, só com o teclado', async ({
    page,
  }) => {
    await openApp(page);

    await page.keyboard.press('Tab');
    await expect(prevButton(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(weekLabel(page, '7 – 13 set')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(nextButton(page)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(weekLabel(page, '21 – 27 set')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(todayButton(page)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
    await expect(column(page, TODAY)).toHaveAttribute('aria-current', 'date');
  });

  test('NAV-06: ao navegar, a região aria-live="polite" anuncia "Semana de 28 set a 4 out"', async ({ page }) => {
    await openApp(page);
    // A região já existe antes da primeira navegação e começa vazia.
    await expect(announcement(page)).toHaveCount(1);
    await expect(announcement(page)).toHaveText('');

    await nextButton(page).click();
    await expect(announcement(page)).toHaveText('Semana de 21 a 27 set');
    await nextButton(page).click();
    await expect(announcement(page)).toHaveText('Semana de 28 set a 4 out');
  });

  test('NAV-07: recarregar sempre volta para a semana atual', async ({ page }) => {
    await openApp(page);
    await nextButton(page).click();
    await nextButton(page).click();
    await expect(weekLabel(page, '28 set – 4 out')).toBeVisible();

    await page.reload();

    await expectWeek(page, WEEK);
    await expect(weekLabel(page, CURRENT_LABEL)).toBeVisible();
    await expect(column(page, TODAY)).toHaveAttribute('aria-current', 'date');
  });

  test('NAV-09: dá para navegar muito longe, para frente e para trás, sem limite', async ({ page }) => {
    await openApp(page);

    for (let i = 0; i < 52; i += 1) await nextButton(page).click();
    await expectWeek(page, weekDays(addDays(TODAY, 52 * 7)));

    for (let i = 0; i < 104; i += 1) await prevButton(page).click();
    await expectWeek(page, weekDays(addDays(TODAY, -52 * 7)));
  });
});

test.describe('contador da semana', () => {
  const counterText = (page: Page, text: string) => page.getByText(text, { exact: true });

  test('CONT-01, CONT-02: "Semana X/Y" conta só tarefas com data na semana visível, e tem nome acessível por extenso', async ({
    page,
  }) => {
    await openApp(page, {
      rawTasks: envelopeV3([
        makeTask({ id: 'a', title: 'Feita', state: 'done', order: 0 }),
        makeTask({ id: 'b', title: 'Pendente', order: 1 }),
        makeTask({ id: 'c', title: 'Andamento', date: '2026-09-19', state: 'in_progress' }),
        // Fora da semana visível: não conta.
        makeTask({ id: 'd', title: 'Semana seguinte', date: '2026-09-22', state: 'done' }),
        makeTask({ id: 'e', title: 'Semana anterior', date: '2026-09-09', state: 'done' }),
      ]),
    });

    await expect(counterText(page, 'Semana 1/3')).toBeVisible();
    await expect(page.getByLabel('1 de 3 tarefas concluídas nesta semana')).toBeVisible();

    await nextButton(page).click();
    await expect(counterText(page, 'Semana 1/1')).toBeVisible();
    await expect(page.getByLabel('1 de 1 tarefas concluídas nesta semana')).toBeVisible();
  });

  test('CONT-03: criar, concluir, mover para fora da semana e excluir atualizam o contador na hora', async ({
    page,
  }) => {
    await openApp(page, {
      rawTasks: envelopeV3([
        makeTask({ id: 'a', title: 'Primeira', order: 0 }),
        makeTask({ id: 'b', title: 'Segunda', order: 1 }),
      ]),
    });
    await expect(counterText(page, 'Semana 0/2')).toBeVisible();

    await column(page, TODAY).getByRole('listitem').filter({ hasText: 'Primeira' }).getByRole('button', { name: 'Pendente' }).click();
    await column(page, TODAY).getByRole('listitem').filter({ hasText: 'Primeira' }).getByRole('button', { name: 'Em andamento' }).click();
    await expect(counterText(page, 'Semana 1/2')).toBeVisible();

    await createTask(page, TODAY, 'Terceira');
    await expect(counterText(page, 'Semana 1/3')).toBeVisible();

    // Mover para fora da semana visível (21/09 é segunda da semana seguinte).
    await openCard(column(page, TODAY), 'Terceira');
    await page.getByRole('dialog').getByLabel('Dia').selectOption('2026-09-21');
    await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(counterText(page, 'Semana 1/2')).toBeVisible();

    await openCard(column(page, TODAY), 'Segunda');
    await page.getByRole('dialog').getByRole('button', { name: 'Excluir tarefa' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(counterText(page, 'Semana 1/1')).toBeVisible();
  });

  test('CONT-04: semana sem tarefas mostra "Semana 0/0"; tarefa sem data não conta em semana nenhuma', async ({
    page,
  }) => {
    await openApp(page, {
      rawTasks: JSON.stringify({
        schemaVersion: 3,
        tasks: [{ ...makeTask({ id: 'n', title: 'Sem data' }), date: null }],
      }),
    });

    await expect(counterText(page, 'Semana 0/0')).toBeVisible();
    await expect(page.getByLabel('0 de 0 tarefas concluídas nesta semana')).toBeVisible();
    await nextButton(page).click();
    await expect(counterText(page, 'Semana 0/0')).toBeVisible();
  });
});

test.describe('rollover', () => {
  test('ao abrir: pendente e em andamento atrasadas vão para hoje; concluída fica onde estava e some da tela', async ({
    page,
  }) => {
    await openApp(page, {
      rawTasks: envelopeV3([
        makeTask({ id: 'a', title: 'Atrasada pendente', date: '2026-09-10', time: '08:00' }),
        makeTask({ id: 'b', title: 'Atrasada andamento', date: '2026-09-15', state: 'in_progress' }),
        makeTask({ id: 'c', title: 'Atrasada concluída', date: '2026-09-10', state: 'done' }),
      ]),
    });

    const today = column(page, TODAY);
    await expect(card(today, 'Atrasada pendente')).toBeVisible();
    await expect(card(today, 'Atrasada andamento')).toBeVisible();
    await expect(page.getByText('Atrasada concluída')).toHaveCount(0);

    const stored = await readTasks(page);
    const byId = Object.fromEntries((stored ?? []).map((t) => [t.id, t]));
    expect(byId.a).toMatchObject({ date: TODAY, time: '08:00', state: 'pending' });
    expect(byId.b).toMatchObject({ date: TODAY, state: 'in_progress' });
    expect(byId.c).toMatchObject({ date: '2026-09-10', state: 'done' });
    // Nenhuma tarefa perdida ou duplicada.
    expect(stored).toHaveLength(3);
    // order de hoje sequencial e sem repetição.
    const todayOrders = (stored ?? []).filter((t) => t.date === TODAY).map((t) => t.order).sort();
    expect(todayOrders).toEqual([0, 1]);
  });

  test('entra depois das tarefas que já estavam em hoje', async ({ page }) => {
    await openApp(page, {
      rawTasks: envelopeV3([
        makeTask({ id: 'h0', title: 'Já de hoje 1', order: 0 }),
        makeTask({ id: 'h1', title: 'Já de hoje 2', order: 1 }),
        makeTask({ id: 'o', title: 'Atrasada', date: '2026-09-10', order: 0 }),
      ]),
    });

    await expect(titlesIn(column(page, TODAY))).toHaveText(['Já de hoje 1', 'Já de hoje 2', 'Atrasada']);
  });

  test('com o app aberto: tarefa pendente de hoje vira "hoje" na virada do dia e é regravada', async ({ page }) => {
    await openApp(page, {
      now: '2026-09-18T23:59:30-03:00',
      rawTasks: envelopeV3([makeTask({ id: 'v', title: 'Vira o dia' })]),
    });
    await expect(card(column(page, '2026-09-18'), 'Vira o dia')).toBeVisible();

    await page.clock.fastForward('01:00');

    await expect(card(column(page, '2026-09-19'), 'Vira o dia')).toBeVisible();
    expect((await readTasks(page))?.[0]).toMatchObject({ id: 'v', date: '2026-09-19' });
  });

  // Original da v1: "concluída de hoje sai da tela quando o dia vira". Na
  // semana seg-dom (SEM-09) ela só sai da tela quando a semana vira; a regra de
  // que a concluída fica salva na data dela é a ATR-07.
  test('ATR-07, SEM-09: tarefa concluída de domingo sai da tela quando a semana vira, mas continua salva', async ({
    page,
  }) => {
    await openApp(page, {
      now: '2026-09-20T23:59:30-03:00',
      rawTasks: envelopeV3([makeTask({ id: 'd', title: 'Feita hoje', date: '2026-09-20', state: 'done' })]),
    });
    await expect(page.getByText('Feita hoje')).toBeVisible();

    await page.clock.fastForward('01:00');

    await expect(page.getByText('Feita hoje')).toHaveCount(0);
    expect((await readTasks(page))?.[0]).toMatchObject({ id: 'd', date: '2026-09-20', state: 'done' });
  });

  test('ATR-07, PAS-04: tarefa concluída de hoje continua na coluna dela (agora passada) quando o dia vira, na mesma semana', async ({
    page,
  }) => {
    await openApp(page, {
      now: '2026-09-18T23:59:30-03:00',
      rawTasks: envelopeV3([makeTask({ id: 'd', title: 'Feita hoje', state: 'done' })]),
    });

    await page.clock.fastForward('01:00');

    await expect(column(page, '2026-09-19')).toHaveAttribute('aria-current', 'date');
    await expect(card(column(page, '2026-09-18'), 'Feita hoje')).toBeVisible();
    expect((await readTasks(page))?.[0]).toMatchObject({ id: 'd', date: '2026-09-18', state: 'done' });
  });
});

test.describe('migração de dados (v1 → v3) e dados ilegíveis', () => {
  test('formato antigo por dia da semana migra para datas reais, sem perda, e é regravado em v3', async ({ page }) => {
    await openApp(page, {
      rawTasks: JSON.stringify({
        schemaVersion: 1,
        tasks: [
          { id: 'a', title: 'V1 segunda A', day: 'mon', state: 'pending', priority: 'high', order: 3 },
          { id: 'b', title: 'V1 segunda B', day: 'mon', state: 'pending', priority: 'low', order: 7 },
          { id: 'c', title: 'V1 sexta', day: 'fri', state: 'done', priority: null, order: 0 },
        ],
      }),
    });

    // Hoje é sexta 18/09: "fri" cai em hoje; "mon" cai na próxima segunda (21/09),
    // que agora é da semana seguinte (fora da semana visível seg-dom, SEM-01).
    await expect(titlesIn(column(page, '2026-09-18'))).toHaveText(['V1 sexta']);
    await expect(page.getByText('V1 segunda A')).toHaveCount(0);
    await nextButton(page).click();
    await expect(titlesIn(column(page, '2026-09-21'))).toHaveText(['V1 segunda A', 'V1 segunda B']);
    await expect(page.getByText('Não foi possível carregar')).toHaveCount(0);

    const stored = await readEnvelope(page);
    expect(stored?.schemaVersion).toBe(3);
    expect(stored?.tasks).toHaveLength(3);
    // order renumerado sequencialmente por data
    expect(stored?.tasks.filter((t) => t.date === '2026-09-21').map((t) => t.order).sort()).toEqual([0, 1]);
  });

  test('JSON corrompido: aviso único, app começa vazio e continua utilizável (e passa a salvar direito)', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: '{isto nao e json' });

    await expect(page.getByText('Não foi possível carregar as tarefas salvas — começando do zero.')).toBeVisible();
    await expect(page.getByText('Nenhuma tarefa')).toHaveCount(7);

    await createTask(page, TODAY, 'Recomeço');
    await expect(card(column(page, TODAY), 'Recomeço')).toBeVisible();
    expect((await readEnvelope(page))?.tasks).toHaveLength(1);
  });

  test('schemaVersion desconhecido e item malformado (horário inválido) também caem no aviso, sem quebrar', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: JSON.stringify({ schemaVersion: 999, tasks: [] }) });
    await expect(page.getByText('Não foi possível carregar')).toBeVisible();

    await page.evaluate(() =>
      window.localStorage.setItem(
        'taskflow:tasks',
        JSON.stringify({
          schemaVersion: 2,
          tasks: [{ id: 'x', title: 'T', date: '2026-09-18', time: '9h30', state: 'pending', priority: null, order: 0 }],
        }),
      ),
    );
    await page.reload();
    await expect(page.getByText('Não foi possível carregar')).toBeVisible();
    await expect(page.getByText('Nenhuma tarefa')).toHaveCount(7);
  });
});
