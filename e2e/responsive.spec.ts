import { expect, test, type Page } from '@playwright/test';
import { TODAY, card, column, dayLabel, envelopeV3, makeTask, openApp, weekDays } from './helpers';

const gridColumns = (page: Page) =>
  page.locator('main').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

const hasHorizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

// v2-semana-calendario (SEM-01): em qualquer layout a ordem de leitura das
// colunas é seg → dom. Lê a posição de cada dia (linha, depois coluna) e
// compara com a ordem da semana.
const WEEK_LABELS = weekDays(TODAY).map(dayLabel);

async function expectReadingOrderMondayToSunday(page: Page): Promise<void> {
  const regions = await page.getByRole('region').evaluateAll((els) =>
    els.map((el) => {
      const rect = el.getBoundingClientRect();
      return { name: el.querySelector('h2')?.textContent ?? '', top: Math.round(rect.top), left: rect.left };
    }),
  );
  const byReading = [...regions].sort((a, b) => a.top - b.top || a.left - b.left).map((r) => r.name);
  expect(byReading).toEqual(WEEK_LABELS);
}

test.describe('layout responsivo', () => {
  test.describe('desktop (1280px)', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('7 colunas, seg → dom da esquerda para a direita, sem rolagem horizontal', async ({ page }) => {
      await openApp(page);
      expect(await gridColumns(page)).toBe(7);
      expect(await hasHorizontalOverflow(page)).toBe(false);
      await expectReadingOrderMondayToSunday(page);
      await expect(page.getByRole('heading', { level: 2 })).toHaveText(WEEK_LABELS);
    });
  });

  test.describe('tablet (768px)', () => {
    test.use({ viewport: { width: 768, height: 1024 } });

    test('4 colunas, seg → dom em ordem de leitura, sem rolagem horizontal', async ({ page }) => {
      await openApp(page);
      expect(await gridColumns(page)).toBe(4);
      expect(await hasHorizontalOverflow(page)).toBe(false);
      await expectReadingOrderMondayToSunday(page);
    });
  });

  test.describe('celular (390px)', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('1 coluna com os dias empilhados (segunda primeiro, domingo por último), sem rolagem horizontal', async ({
      page,
    }) => {
      await openApp(page, {
        rawTasks: envelopeV3([
          makeTask({ id: 'a', title: 'Reunião de alinhamento com a equipe de produto e design sobre o próximo trimestre' }),
        ]),
      });

      expect(await gridColumns(page)).toBe(1);
      expect(await hasHorizontalOverflow(page)).toBe(false);
      const boxes = await page.getByRole('region').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
      expect([...boxes].sort((x, y) => x - y)).toEqual(boxes);
      // SEM-01: a pilha começa na segunda (14/09) e termina no domingo (20/09).
      await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('14/09');
      await expect(page.getByRole('heading', { level: 2 }).last()).toContainText('20/09');
      await expectReadingOrderMondayToSunday(page);
    });

    test('controles com alvo de toque de pelo menos 44px de altura', async ({ page }) => {
      await openApp(page);

      const toggle = await page.getByRole('button', { name: /tema/i }).first().boundingBox();
      const add = await column(page, TODAY).getByRole('button', { name: '+ Adicionar tarefa' }).boundingBox();
      expect(toggle?.height).toBeGreaterThanOrEqual(44);
      expect(add?.height).toBeGreaterThanOrEqual(44);
    });

    test('o modal cabe na tela e os campos evitam o zoom automático do iOS (fonte >= 16px)', async ({ page }) => {
      await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Cabe na tela' })]) });

      await card(column(page, TODAY), 'Cabe na tela').click();
      const dialog = page.getByRole('dialog');
      const box = await dialog.boundingBox();
      const viewport = page.viewportSize()!;
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
      await expect(dialog.getByLabel('Nome')).toHaveCSS('font-size', '16px');
      await expect(dialog.getByRole('button', { name: 'Excluir tarefa' })).toBeVisible();
    });
  });
});

// NAV-05: os controles de navegação e o contador cabem e funcionam num celular
// estreito (360 px), sem rolagem horizontal. O app usa a fonte do sistema: no
// Windows cai na Segoe UI, mas no Linux do CI cai numa fonte bem mais larga
// (DejaVu Sans), que empurrava o botão de tema para fora da tela. A segunda
// rodada força uma fonte larga (DejaVu Sans no Linux, Verdana no Windows) para
// o problema aparecer em qualquer máquina.
const HEADER_FONTS = [
  { label: 'fonte do sistema', fontFamily: null },
  { label: 'fonte larga forçada', fontFamily: '"DejaVu Sans", Verdana, sans-serif' },
] as const;

test.describe('cabeçalho com navegação e contador (celular de 360px)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const { label, fontFamily } of HEADER_FONTS) {
    test(`rótulo da semana, ‹, ›, "Voltar para hoje", o contador e o botão de tema ficam visíveis e dentro da tela, e a navegação funciona (${label})`, async ({
      page,
    }) => {
      await openApp(page, { rawTasks: envelopeV3([makeTask({ id: 'a', title: 'Uma', state: 'done' }), makeTask({ id: 'b', title: 'Duas' })]) });
      if (fontFamily) {
        await page.addStyleTag({ content: `* { font-family: ${fontFamily} !important; }` });
      }

      const viewport = page.viewportSize()!;
      const controls = [
        page.getByRole('button', { name: 'Semana anterior' }),
        page.getByRole('button', { name: 'Próxima semana' }),
        page.getByRole('button', { name: 'Voltar para hoje' }),
        page.getByText('14 – 20 set', { exact: true }),
        page.getByText('Semana 1/2', { exact: true }),
        page.getByRole('button', { name: 'Mudar para tema escuro' }),
      ];
      for (const control of controls) {
        await expect(control).toBeVisible();
        const box = (await control.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }
      expect(await hasHorizontalOverflow(page)).toBe(false);

      await page.getByRole('button', { name: 'Próxima semana' }).click();
      await expect(page.getByText('21 – 27 set', { exact: true })).toBeVisible();
      await expect(page.getByText('Semana 0/0', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Voltar para hoje' }).click();
      await expect(page.getByText('14 – 20 set', { exact: true })).toBeVisible();
    });
  }
});
