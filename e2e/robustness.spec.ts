import { expect, test } from '@playwright/test';
import {
  MONDAY,
  MONDAY_NOW,
  TODAY,
  card,
  column,
  createTask,
  dayLabel,
  envelopeV3,
  makeTask,
  openApp,
  openCard,
  readTasks,
  weekDays,
} from './helpers';

// Datas são texto local (`YYYY-MM-DD`), nunca UTC. Estes testes rodam o app em
// fusos e datas onde o erro clássico de "um dia a menos" (ou a semana com dia
// repetido/faltando) apareceria. v2-semana-calendario: a tela mostra a semana
// seg-dom que contém `todayIso` (SEM-01, SEM-11), não mais "hoje + 6".
async function expectWindow(page: Parameters<typeof openApp>[0], todayIso: string): Promise<void> {
  const expected = weekDays(todayIso).map(dayLabel);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(expected);
  await expect(column(page, todayIso)).toHaveAttribute('aria-current', 'date');
}

test.describe('fusos horários', () => {
  test.describe('oeste de UTC, à noite (Los Angeles)', () => {
    test.use({ timezoneId: 'America/Los_Angeles' });

    test('23:30 do dia 18 lá ainda é dia 18 (em UTC já seria 19)', async ({ page }) => {
      await openApp(page, { now: '2026-09-18T23:30:00-07:00' });
      await expectWindow(page, '2026-09-18');
    });
  });

  test.describe('leste de UTC, de madrugada (Auckland)', () => {
    test.use({ timezoneId: 'Pacific/Auckland' });

    test('00:30 do domingo 27 lá ainda é dia 27 (em UTC seria 26), última coluna da semana; o dia tem o início do horário de verão local', async ({
      page,
    }) => {
      await openApp(page, { now: '2026-09-27T00:30:00+12:00' });
      await expectWindow(page, '2026-09-27');
    });
  });

  test.describe('horário de verão (Nova York)', () => {
    test.use({ timezoneId: 'America/New_York' });

    test('semana que atravessa o fim do horário de verão (dia de 25h) tem 7 dias distintos e seguidos', async ({
      page,
    }) => {
      await openApp(page, { now: '2026-10-30T12:00:00-04:00' }); // 1º/11 tem 25h
      await expectWindow(page, '2026-10-30');
    });

    test('semana que atravessa o início do horário de verão (dia de 23h) também', async ({ page }) => {
      await openApp(page, { now: '2026-03-06T12:00:00-05:00' }); // 8/03 tem 23h
      await expectWindow(page, '2026-03-06');
    });

    test('a virada do dia com o app aberto funciona na noite do início do horário de verão', async ({ page }) => {
      await openApp(page, {
        now: '2026-03-07T23:59:30-05:00',
        rawTasks: envelopeV3([makeTask({ id: 'v', title: 'Vira o dia', date: '2026-03-07' })]),
      });

      await page.clock.fastForward('01:00');

      await expectWindow(page, '2026-03-08');
      await expect(card(column(page, '2026-03-08'), 'Vira o dia')).toBeVisible();
    });
  });
});

test.describe('calendário', () => {
  test('a semana atravessa a virada de ano (SEM-07)', async ({ page }) => {
    await openApp(page, { now: '2026-12-29T12:00:00-03:00' });
    await expectWindow(page, '2026-12-29');
    await expect(page.getByRole('heading', { level: 2 }).last()).toHaveText(dayLabel('2027-01-03'));
  });

  test('a semana inclui 29 de fevereiro em ano bissexto', async ({ page }) => {
    await openApp(page, { now: '2028-02-28T12:00:00-03:00' });
    await expectWindow(page, '2028-02-28');
    await expect(page.getByRole('heading', { level: 2, name: dayLabel('2028-02-29') })).toBeVisible();
  });

  test('o calendário pula de 28/02 para 01/03 em ano não bissexto', async ({ page }) => {
    await openApp(page, { now: '2027-02-26T12:00:00-03:00' });
    await expectWindow(page, '2027-02-26');
    await expect(page.getByRole('heading', { level: 2 }).last()).toHaveText(dayLabel('2027-02-28'));
    await expect(page.getByRole('heading', { level: 2, name: dayLabel('2027-02-29') })).toHaveCount(0);

    await page.getByRole('button', { name: 'Próxima semana' }).click();
    await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(dayLabel('2027-03-01'));
  });

  test('uma tarefa criada em um dia de fim de mês continua nesse dia depois de recarregar', async ({ page }) => {
    await openApp(page, { now: '2026-12-29T12:00:00-03:00' });

    await createTask(page, '2027-01-01', 'Ano novo');
    await page.reload();

    await expect(card(column(page, '2027-01-01'), 'Ano novo')).toBeVisible();
  });
});

test.describe('modal aberto enquanto os dados mudam em outra aba', () => {
  test('salvar uma tarefa que já foi excluída em outra aba mostra o erro claro e não a recria', async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await openApp(first, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Alvo' })]) });
    await openApp(second);
    await expect(card(column(second, '2026-09-18'), 'Alvo')).toBeVisible();

    await openCard(column(first, '2026-09-18'), 'Alvo');
    const dialog = first.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Alvo editado');

    // A outra aba exclui a tarefa enquanto este modal está aberto.
    await openCard(column(second, '2026-09-18'), 'Alvo');
    await second.getByRole('dialog').getByRole('button', { name: 'Excluir tarefa' }).click();
    await second.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click();
    await expect(card(column(first, '2026-09-18'), 'Alvo')).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Salvar' }).click();

    await expect(dialog.getByRole('alert')).toContainText('Esta tarefa não existe mais');
    await expect(card(column(first, '2026-09-18'), 'Alvo editado')).toHaveCount(0);
    expect(await readTasks(first)).toEqual([]);
  });
});

// Item adiado desde as Stories 2.1/2.2: "sem proteção contra duplo clique".
// Duas chamadas antes do re-render leriam o mesmo `state.tasks` e duplicariam
// (ou reindexariam com dado velho). Aqui o duplo clique é real, no navegador.
test.describe('duplo clique', () => {
  test('duplo clique em "Adicionar tarefa" cria UMA tarefa', async ({ page }) => {
    await openApp(page);
    await column(page, '2026-09-18').getByRole('button', { name: '+ Adicionar tarefa' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Só uma');

    await dialog.getByRole('button', { name: 'Adicionar tarefa', exact: true }).dblclick();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Só uma', { exact: true })).toHaveCount(1);
    expect(await readTasks(page)).toHaveLength(1);
  });

  test('duplo clique em "Salvar" na edição não duplica nem reordena com dado velho', async ({ page }) => {
    await openApp(page, {
      rawTasks: envelopeV3([
        makeTask({ id: 'a', title: 'A', order: 0 }),
        makeTask({ id: 'b', title: 'B', order: 1 }),
      ]),
    });
    await openCard(column(page, '2026-09-18'), 'B');
    await page.getByRole('dialog').getByLabel('Nome').fill('B editada');

    await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).dblclick();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    const stored = await readTasks(page);
    expect(stored?.map((t) => t.title)).toEqual(['A', 'B editada']);
    expect(stored?.map((t) => t.order)).toEqual([0, 1]);
  });

  test('duplo clique em "Excluir" (confirmação) exclui só essa tarefa', async ({ page }) => {
    // O relógio fica na segunda 14/09: hoje é a 1ª coluna, como na v1. Na sexta
    // o botão do modal fica sobre a coluna de hoje (5ª) e o 2º clique do duplo
    // clique cai no cartão "C", que sobe para o lugar de "B", e abre a edição
    // dele: artefato de geometria do teste, não do app.
    await openApp(page, {
      now: MONDAY_NOW,
      rawTasks: envelopeV3([
        makeTask({ id: 'a', title: 'A', date: MONDAY, order: 0 }),
        makeTask({ id: 'b', title: 'B', date: MONDAY, order: 1 }),
        makeTask({ id: 'c', title: 'C', date: MONDAY, order: 2 }),
      ]),
    });
    await openCard(column(page, MONDAY), 'B');
    await page.getByRole('dialog').getByRole('button', { name: 'Excluir tarefa' }).click();

    await page.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).dblclick();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    const stored = await readTasks(page);
    expect(stored?.map((t) => t.title)).toEqual(['A', 'C']);
    expect(stored?.map((t) => t.order)).toEqual([0, 1]);
  });
});

// v2-semana-calendario: falhas e viradas com o formato v3.
const LOAD_ERROR = 'Não foi possível carregar as tarefas salvas — começando do zero.';

test.describe('rollover com gravação falhando (ATR-09)', () => {
  test('nada é movido nem marcado enquanto a gravação falha; ao voltar a gravar, o rollover marca a tarefa', async ({
    page,
  }) => {
    const seed = envelopeV3([
      makeTask({ id: 'o', title: 'Esqueci', date: '2026-09-15', order: 0 }),
      makeTask({ id: 'h', title: 'De hoje', order: 0 }),
    ]);
    await openApp(page, { rawTasks: seed });
    // Estado de partida limpo: o rollover da abertura já gravou. Volta ao seed e
    // recarrega com `setItem` quebrado para as chaves de tarefas (a quebra vale
    // enquanto `sessionStorage` tiver a marca, que sobrevive ao reload).
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function setItem(key: string, value: string) {
        if (key === 'taskflow:tasks' && window.sessionStorage.getItem('break-writes') === '1') {
          throw new DOMException('quota exceeded', 'QuotaExceededError');
        }
        return original.call(this, key, value);
      };
    });
    await page.evaluate((raw) => {
      window.localStorage.setItem('taskflow:tasks', raw);
      window.sessionStorage.setItem('break-writes', '1');
    }, seed);
    await page.reload();

    await expect(page.getByRole('alert')).toContainText('Não foi possível mover as tarefas atrasadas para hoje');
    // A tarefa continua no dia antigo, sem marca, na tela e no storage.
    await expect(card(column(page, '2026-09-15'), 'Esqueci')).toBeVisible();
    await expect(page.getByText('Atrasada desde')).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem('taskflow:tasks'))).toBe(seed);

    // A gravação volta e a nova tentativa (a cada 60 s) move e marca.
    await page.evaluate(() => window.sessionStorage.removeItem('break-writes'));
    await page.clock.fastForward('01:00');

    await expect(card(column(page, TODAY), 'Esqueci')).toBeVisible();
    await expect(column(page, TODAY).getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(await readTasks(page)).toMatchObject([
      { id: 'o', date: TODAY, overdueSince: '2026-09-15' },
      { id: 'h', date: TODAY, overdueSince: null },
    ]);
  });
});

test.describe('modal aberto atravessando a meia-noite (EDGE-05)', () => {
  test('salvar uma data que ficou no passado grava a tarefa e o rollover a traz para hoje, "Atrasada desde" a data salva', async ({
    page,
  }) => {
    await openApp(page, { now: '2026-09-18T23:59:30-03:00' });
    await column(page, '2026-09-18').getByRole('button', { name: '+ Adicionar tarefa' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Atravessa a meia-noite');

    await page.clock.fastForward('01:00');
    await expect(column(page, '2026-09-19')).toHaveAttribute('aria-current', 'date');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Adicionar tarefa', exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(card(column(page, '2026-09-19'), 'Atravessa a meia-noite')).toBeVisible();
    await expect(column(page, '2026-09-19').getByText('Atrasada desde 18/09', { exact: true })).toBeVisible();
    expect(await readTasks(page)).toMatchObject([
      { title: 'Atravessa a meia-noite', date: '2026-09-19', state: 'pending', overdueSince: '2026-09-18' },
    ]);
  });
});

test.describe('v3 com "atrasada desde" inconsistente (DADOS-04)', () => {
  const base = makeTask({ id: 'x', title: 'Inconsistente', date: '2026-09-18' });

  for (const [name, task] of [
    ['igual à data da tarefa', { ...base, overdueSince: '2026-09-18' }],
    ['posterior à data da tarefa', { ...base, overdueSince: '2026-09-19' }],
    ['em tarefa sem data', { ...base, date: null, overdueSince: '2026-09-10' }],
    ['que não é uma data de calendário', { ...base, overdueSince: '2026-02-30' }],
  ] as const) {
    test(`marca ${name} → o conjunto é ilegível: começa vazio com o aviso de carga`, async ({ page }) => {
      await openApp(page, { rawTasks: JSON.stringify({ schemaVersion: 3, tasks: [task] }) });

      await expect(page.getByText(LOAD_ERROR)).toBeVisible();
      await expect(page.getByText('Nenhuma tarefa')).toHaveCount(7);
      await expect(page.getByText('Inconsistente')).toHaveCount(0);
    });
  }
});
