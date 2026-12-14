import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '../../state/ThemeContext';
import { Header } from './Header';

function renderHeader() {
  return render(
    <ThemeProvider>
      <Header
        navigation={{
          label: '14 – 20 set',
          isCurrent: true,
          onPrev: vi.fn(),
          onNext: vi.fn(),
          onToday: vi.fn(),
          announcement: null,
        }}
        counter={{ done: 1, total: 3 }}
      />
    </ThemeProvider>,
  );
}

function cleanRootTheme() {
  delete document.documentElement.dataset.theme;
}

describe('Header', () => {
  beforeEach(() => {
    window.localStorage.clear();
    cleanRootTheme();
  });

  afterEach(() => {
    cleanRootTheme();
  });

  it('exibe o título "TaskFlow"', () => {
    renderHeader();
    expect(screen.getByText('TaskFlow')).toBeTruthy();
  });

  it('é um landmark de cabeçalho com o título', () => {
    renderHeader();
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('heading', { name: 'TaskFlow' })).toBeTruthy();
  });

  it('desenha a navegação de semana e o contador (A14)', () => {
    renderHeader();
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('button', { name: 'Semana anterior' })).toBeTruthy();
    expect(within(header).getByText('14 – 20 set')).toBeTruthy();
    expect(within(header).getByLabelText('1 de 3 tarefas concluídas nesta semana').textContent).toBe('Semana 1/3');
  });

  it('inclui o Alternador de Tema à direita do título', () => {
    renderHeader();
    const header = screen.getByRole('banner');
    const title = screen.getByText('TaskFlow');
    const toggle = screen.getByRole('button', { name: 'Mudar para tema escuro' });

    // `header.contains(toggle)` sozinho é indiferente à ordem no DOM — o
    // teste passaria mesmo com o Alternador ANTES do título, invertendo o
    // layout que `justify-content: space-between` produz. Verificar a ordem
    // real dos filhos do Cabeçalho.
    expect(header.children[0]).toBe(title);
    expect(header.children[header.children.length - 1]).toBe(toggle);
  });
});
