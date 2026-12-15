import { expect, test, type Page } from '@playwright/test';
import {
  TODAY,
  addDays,
  breakStorageWrites,
  card,
  openCard,
  column,
  createTask,
  envelopeV3,
  makeTask,
  openApp,
  readTasks,
  restoreStorage,
  titlesIn,
} from './helpers';

const TOMORROW = addDays(TODAY, 1);

test.describe('criar tarefa', () => {
  test('aparece na hora, na coluna certa, pendente, e persiste com horário e prioridade', async ({ page }) => {
    await openApp(page);

    await createTask(page, TODAY, 'Escrever relatório', { time: '09:30', priority: 'Alta' });

    const today = column(page, TODAY);
    await expect(card(today, 'Escrever relatório')).toBeVisible();
    await expect(today.getByRole('button', { name: 'Pendente' })).toBeVisible();
    await expect(today.getByRole('button', { name: 'Alta' })).toBeVisible();
    await expect(today.getByText('09:30')).toBeVisible();
    expect(await readTasks(page)).toMatchObject([
      { title: 'Escrever relatório', date: TODAY, time: '09:30', priority: 'high', state: 'pending' },
    ]);
  });

  test('ordena por horário: sem horário primeiro (na ordem de criação), depois os com horário do mais cedo ao mais tarde', async ({
    page,
  }) => {
    await openApp(page);

    await createTask(page, TODAY, 'Tarde', { time: '15:00' });
    await createTask(page, TODAY, 'Sem hora A');
    await createTask(page, TODAY, 'Cedo', { time: '08:15' });
    await createTask(page, TODAY, 'Sem hora B', { priority: 'Alta' });

    await expect(titlesIn(column(page, TODAY))).toHaveText(['Sem hora A', 'Sem hora B', 'Cedo', 'Tarde']);
  });

  test('sem nome não salva: o modal continua aberto e nada é criado', async ({ page }) => {
    await openApp(page);

    await column(page, TODAY).getByRole('button', { name: '+ Adicionar tarefa' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Adicionar tarefa', exact: true }).click();

    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Nome')).toHaveAttribute('aria-invalid', 'true');
    expect(await readTasks(page)).toBeNull();
  });
});

test.describe('editar e excluir', () => {
  test('editar nome, horário e dia: a tarefa muda de coluna e se reposiciona', async ({ page }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Original' })]) });

    await openCard(column(page, TODAY), 'Original');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Editada');
    await dialog.getByLabel('Horário').fill('10:00');
    await dialog.getByLabel('Dia').selectOption(TOMORROW);
    await dialog.getByRole('button', { name: 'Salvar' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Original')).toHaveCount(0);
    await expect(card(column(page, TOMORROW), 'Editada')).toBeVisible();
    expect(await readTasks(page)).toMatchObject([{ id: 'a', title: 'Editada', date: TOMORROW, time: '10:00' }]);
  });

  test('editar não altera o estado da tarefa', async ({ page }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Em curso', state: 'in_progress' })]) });

    await openCard(column(page, TODAY), 'Em curso');
    await page.getByRole('dialog').getByLabel('Nome').fill('Em curso (editada)');
    await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();

    await expect(column(page, TODAY).getByRole('button', { name: 'Em andamento' })).toBeVisible();
  });

  test('excluir pede confirmação: cancelar mantém a tarefa, confirmar remove de vez', async ({ page }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Descartável' })]) });

    await openCard(column(page, TODAY), 'Descartável');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Excluir tarefa' }).click();
    await expect(dialog.getByText('Excluir esta tarefa? Essa ação não pode ser desfeita.')).toBeVisible();

    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog.getByLabel('Nome')).toHaveValue('Descartável');
    expect(await readTasks(page)).toHaveLength(1);

    await dialog.getByRole('button', { name: 'Excluir tarefa' }).click();
    await dialog.getByRole('button', { name: 'Excluir', exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Descartável')).toHaveCount(0);
    expect(await readTasks(page)).toEqual([]);
  });
});

test.describe('estado e prioridade pelos controles do cartão', () => {
  test('o indicador cicla Pendente → Em andamento → Concluída → Pendente, sem abrir o modal, e a concluída fica riscada', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Ciclo' })]) });
    const today = column(page, TODAY);
    const title = today.getByText('Ciclo', { exact: true });

    await today.getByRole('button', { name: 'Pendente' }).click();
    await expect(today.getByRole('button', { name: 'Em andamento' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(title).toHaveCSS('text-decoration-line', 'none');

    await today.getByRole('button', { name: 'Em andamento' }).click();
    await expect(today.getByRole('button', { name: 'Concluída' })).toBeVisible();
    await expect(title).toHaveCSS('text-decoration-line', 'line-through');
    expect((await readTasks(page))?.[0].state).toBe('done');

    await today.getByRole('button', { name: 'Concluída' }).click();
    await expect(today.getByRole('button', { name: 'Pendente' })).toBeVisible();
    await expect(title).toHaveCSS('text-decoration-line', 'none');
  });

  test('a tag de prioridade cicla Sem prioridade → Baixa → Média → Alta → Sem prioridade, sem abrir o modal nem mexer no estado nem na ordem', async ({
    page,
  }) => {
    await openApp(page, {
      rawTasks: envelopeV3([
        makeTask({ id: 'a', title: 'Primeira', order: 0 }),
        makeTask({ id: 'b', title: 'Segunda', order: 1, state: 'in_progress' }),
      ]),
    });
    const second = column(page, TODAY).getByRole('listitem').filter({ hasText: 'Segunda' });

    for (const [from, to] of [
      ['Sem prioridade', 'Baixa'],
      ['Baixa', 'Média'],
      ['Média', 'Alta'],
      ['Alta', 'Sem prioridade'],
    ]) {
      await second.getByRole('button', { name: from, exact: true }).click();
      await expect(second.getByRole('button', { name: to, exact: true })).toBeVisible();
    }

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(second.getByRole('button', { name: 'Em andamento' })).toBeVisible();
    await expect(titlesIn(column(page, TODAY))).toHaveText(['Primeira', 'Segunda']);
  });

  test('pelo teclado: Enter/Espaço no indicador cicla o estado', async ({ page }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Teclado' })]) });
    const today = column(page, TODAY);

    await today.getByRole('button', { name: 'Pendente' }).focus();
    await page.keyboard.press('Enter');
    await expect(today.getByRole('button', { name: 'Em andamento' })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(today.getByRole('button', { name: 'Concluída' })).toBeVisible();
  });
});

test.describe('foco depois do modal', () => {
  test('Esc no modal de criação devolve o foco ao "+ Adicionar tarefa" que o abriu', async ({ page }) => {
    await openApp(page);
    const addButton = column(page, TOMORROW).getByRole('button', { name: '+ Adicionar tarefa' });

    await addButton.click();
    await expect(page.getByRole('dialog').getByLabel('Nome')).toBeFocused();
    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(addButton).toBeFocused();
  });

  test('fechar a edição devolve o foco ao cartão; salvar mudando de dia leva o foco ao "+ Adicionar tarefa" da coluna de origem', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Foco' })]) });
    const today = column(page, TODAY);

    await openCard(today, 'Foco');
    await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click();
    await expect(card(today, 'Foco')).toBeFocused();

    await openCard(today, 'Foco');
    await page.getByRole('dialog').getByLabel('Dia').selectOption(TOMORROW);
    await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();
    await expect(today.getByRole('button', { name: '+ Adicionar tarefa' })).toBeFocused();
  });

  test('o foco fica preso dentro do modal enquanto ele está aberto (Tab não escapa)', async ({ page }) => {
    await openApp(page);
    await column(page, TODAY).getByRole('button', { name: '+ Adicionar tarefa' }).click();
    const dialog = page.getByRole('dialog');

    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
  });
});

test.describe('falha ao gravar no localStorage', () => {
  test('criar: o modal continua aberto com erro e com o que foi digitado; nada é criado; ao voltar a gravar, funciona', async ({
    page,
  }) => {
    await openApp(page);
    await column(page, TODAY).getByRole('button', { name: '+ Adicionar tarefa' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Não pode se perder');
    await breakStorageWrites(page);

    await dialog.getByRole('button', { name: 'Adicionar tarefa', exact: true }).click();

    await expect(dialog.getByRole('alert')).toHaveText('Não foi possível salvar a tarefa. Tente novamente.');
    await expect(dialog.getByLabel('Nome')).toHaveValue('Não pode se perder');
    await expect(column(page, TODAY).getByText('Não pode se perder')).toHaveCount(0);

    await restoreStorage(page);
    await dialog.getByRole('button', { name: 'Adicionar tarefa', exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(card(column(page, TODAY), 'Não pode se perder')).toBeVisible();
    expect(await readTasks(page)).toHaveLength(1);
  });

  test('mudar o estado: o indicador NÃO muda quando a escrita falha', async ({ page }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Estável' })]) });
    const today = column(page, TODAY);
    await breakStorageWrites(page);

    await today.getByRole('button', { name: 'Pendente' }).click();

    await expect(today.getByRole('button', { name: 'Pendente' })).toBeVisible();
    await expect(today.getByRole('button', { name: 'Em andamento' })).toHaveCount(0);
  });
});

// v2-semana-calendario: criar e editar na semana navegável. O relógio é a
// sexta 18/09/2026 (`NOW`): 14 a 17/09 são dias passados, 18 é hoje, 19 e 20
// são futuros; 21 a 27/09 são a semana seguinte.
const nextButton = (page: Page) => page.getByRole('button', { name: 'Próxima semana' });
const prevButton = (page: Page) => page.getByRole('button', { name: 'Semana anterior' });
const todayButton = (page: Page) => page.getByRole('button', { name: 'Voltar para hoje' });

test.describe('criar numa semana futura', () => {
  test('NAV-08: navegar até a semana, criar na quinta e ver a tarefa nesse dia; voltar para hoje e avançar mostra de novo', async ({
    page,
  }) => {
    await openApp(page);
    await nextButton(page).click();

    await createTask(page, '2026-09-24', 'Planejada', { time: '11:00' });

    await expect(card(column(page, '2026-09-24'), 'Planejada')).toBeVisible();
    expect(await readTasks(page)).toMatchObject([
      { title: 'Planejada', date: '2026-09-24', time: '11:00', state: 'pending', overdueSince: null },
    ]);

    await todayButton(page).click();
    await expect(page.getByText('Planejada')).toHaveCount(0);
    await nextButton(page).click();
    await expect(card(column(page, '2026-09-24'), 'Planejada')).toBeVisible();
  });
});

test.describe('dias passados (PAS)', () => {
  const pastDone = makeTask({ id: 'p', title: 'Feita na semana passada', date: '2026-09-09', state: 'done', priority: 'low' });

  test('PAS-01: dias anteriores a hoje não têm "+ Adicionar tarefa"; hoje e os seguintes têm', async ({ page }) => {
    await openApp(page);

    for (const day of ['2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17']) {
      await expect(column(page, day).getByRole('button', { name: '+ Adicionar tarefa' })).toHaveCount(0);
    }
    for (const day of ['2026-09-18', '2026-09-19', '2026-09-20']) {
      await expect(column(page, day).getByRole('button', { name: '+ Adicionar tarefa' })).toHaveCount(1);
    }

    await prevButton(page).click();
    await expect(page.getByRole('button', { name: '+ Adicionar tarefa' })).toHaveCount(0);
  });

  test('PAS-04: numa semana passada a tarefa concluída pode mudar a prioridade, ser editada e ser excluída', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: envelopeV3([pastDone]) });
    await prevButton(page).click();
    const day = column(page, '2026-09-09');
    await expect(card(day, 'Feita na semana passada')).toBeVisible();
    await expect(day.getByRole('button', { name: 'Concluída' })).toBeVisible();

    await day.getByRole('button', { name: 'Baixa', exact: true }).click();
    await expect(day.getByRole('button', { name: 'Média', exact: true })).toBeVisible();
    expect(await readTasks(page)).toMatchObject([{ id: 'p', priority: 'medium', state: 'done', date: '2026-09-09' }]);

    await openCard(day, 'Feita na semana passada');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Editada no passado');
    await dialog.getByRole('button', { name: 'Salvar' }).click();
    await expect(dialog).toBeHidden();
    await expect(card(day, 'Editada no passado')).toBeVisible();
    expect(await readTasks(page)).toMatchObject([{ id: 'p', title: 'Editada no passado', date: '2026-09-09', state: 'done' }]);

    await openCard(day, 'Editada no passado');
    await dialog.getByRole('button', { name: 'Excluir tarefa' }).click();
    await dialog.getByRole('button', { name: 'Excluir', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Editada no passado')).toHaveCount(0);
    expect(await readTasks(page)).toEqual([]);
  });

  test('PAS-05: o seletor de Dia da edição mostra a data da tarefa primeiro, selecionada, seguida de hoje e dos 6 dias seguintes; salvar sem mexer mantém a data', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: envelopeV3([pastDone]) });
    await prevButton(page).click();

    await openCard(column(page, '2026-09-09'), 'Feita na semana passada');
    const dialog = page.getByRole('dialog');
    const select = dialog.getByLabel('Dia');

    expect(await select.locator('option').evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value))).toEqual(
      ['2026-09-09', ...Array.from({ length: 7 }, (_, i) => addDays(TODAY, i))],
    );
    await expect(select).toHaveValue('2026-09-09');

    await dialog.getByRole('button', { name: 'Salvar' }).click();
    await expect(dialog).toBeHidden();
    expect(await readTasks(page)).toMatchObject([{ id: 'p', date: '2026-09-09', state: 'done' }]);
  });
});

test.describe('tarefa atrasada (marca "Atrasada desde")', () => {
  test('ATR-06: editar nome, horário e prioridade, ciclar a prioridade e passar para Em andamento mantém a marca', async ({
    page,
  }) => {
    await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'o', title: 'Esqueci', date: '2026-09-15' })]) });
    const today = column(page, TODAY);
    await expect(today.getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();

    await openCard(today, 'Esqueci');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nome').fill('Esqueci (editada)');
    await dialog.getByLabel('Horário').fill('16:45');
    await dialog.getByLabel('Prioridade').selectOption({ label: 'Alta' });
    await dialog.getByRole('button', { name: 'Salvar' }).click();
    await expect(dialog).toBeHidden();

    await today.getByRole('button', { name: 'Alta', exact: true }).click();
    await today.getByRole('button', { name: 'Pendente' }).click();

    await expect(today.getByRole('button', { name: 'Em andamento' })).toBeVisible();
    await expect(today.getByText('Atrasada desde 15/09', { exact: true })).toBeVisible();
    expect(await readTasks(page)).toMatchObject([
      {
        id: 'o',
        title: 'Esqueci (editada)',
        time: '16:45',
        priority: null,
        state: 'in_progress',
        date: TODAY,
        overdueSince: '2026-09-15',
      },
    ]);
  });

  test('ATR-08: concluída de um dia passado que volta a pendente vai para hoje, "Atrasada desde" a data em que estava', async ({
    page,
  }) => {
    await openApp(page, {
      rawTasks: envelopeV3([makeTask({ id: 'd', title: 'Reaberta', date: '2026-09-16', state: 'done' })]),
    });
    const past = column(page, '2026-09-16');
    await expect(card(past, 'Reaberta')).toBeVisible();

    await past.getByRole('button', { name: 'Concluída' }).click();

    await expect(card(column(page, TODAY), 'Reaberta')).toBeVisible();
    await expect(column(page, TODAY).getByText('Atrasada desde 16/09', { exact: true })).toBeVisible();
    await expect(past.getByText('Reaberta')).toHaveCount(0);
    expect(await readTasks(page)).toMatchObject([
      { id: 'd', date: TODAY, state: 'pending', overdueSince: '2026-09-16' },
    ]);
  });
});
