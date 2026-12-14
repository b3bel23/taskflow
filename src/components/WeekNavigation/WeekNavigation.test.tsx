import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WeekNavigation, type WeekNavigationProps } from './WeekNavigation';

function renderNav(overrides: Partial<WeekNavigationProps> = {}) {
  const props: WeekNavigationProps = {
    label: '21 – 27 set',
    isCurrent: false,
    onPrev: vi.fn(),
    onNext: vi.fn(),
    onToday: vi.fn(),
    announcement: null,
    ...overrides,
  };
  render(<WeekNavigation {...props} />);
  return props;
}

// v2-semana-calendario T9 (NAV-04, NAV-05, NAV-06).
describe('WeekNavigation', () => {
  it('expõe os três controles com os nomes acessíveis exatos, como <button> nativos (NAV-05)', () => {
    renderNav();

    // <button> nativo: Tab foca, Enter e Espaço ativam sem código extra.
    for (const name of ['Semana anterior', 'Próxima semana', 'Voltar para hoje']) {
      expect(screen.getByRole('button', { name }).tagName).toBe('BUTTON');
    }
  });

  it('mostra o rótulo do intervalo da semana visível', () => {
    renderNav({ label: '28 set – 4 out' });

    expect(screen.getByText('28 set – 4 out')).toBeTruthy();
  });

  it('cada controle chama o seu handler ao ser ativado', () => {
    const props = renderNav();

    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para hoje' }));

    expect(props.onPrev).toHaveBeenCalledTimes(1);
    expect(props.onNext).toHaveBeenCalledTimes(1);
    expect(props.onToday).toHaveBeenCalledTimes(1);
  });

  it('fora da semana atual, "Voltar para hoje" não fica desabilitado (NAV-03)', () => {
    renderNav({ isCurrent: false });

    expect(screen.getByRole('button', { name: 'Voltar para hoje' }).getAttribute('aria-disabled')).not.toBe('true');
  });

  it('na semana atual, "Voltar para hoje" tem aria-disabled="true", segue focável e o clique não chama onToday (NAV-04)', () => {
    const props = renderNav({ isCurrent: true });
    const button = screen.getByRole('button', { name: 'Voltar para hoje' });

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect((button as HTMLButtonElement).disabled).toBe(false);
    button.focus();
    expect(document.activeElement).toBe(button);

    fireEvent.click(button);
    expect(props.onToday).not.toHaveBeenCalled();
  });

  it('o texto do anúncio aparece numa região aria-live="polite" (NAV-06)', () => {
    renderNav({ announcement: 'Semana de 28 set a 4 out' });

    const region = screen.getByText('Semana de 28 set a 4 out');
    expect(region.getAttribute('aria-live')).toBe('polite');
  });

  it('a região aria-live fica montada mesmo sem anúncio (NAV-06)', () => {
    const { container } = render(
      <WeekNavigation
        label="21 – 27 set"
        isCurrent={false}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onToday={vi.fn()}
        announcement={null}
      />,
    );

    expect(container.querySelector('[aria-live="polite"]')).not.toBeNull();
  });
});
