import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WeekCounter } from './WeekCounter';

// v2-semana-calendario T10 (CONT-01, CONT-02, CONT-04).
describe('WeekCounter', () => {
  it('4 de 9: texto "Semana 4/9" e nome acessível por extenso (CONT-01, CONT-02)', () => {
    render(<WeekCounter done={4} total={9} />);

    const counter = screen.getByLabelText('4 de 9 tarefas concluídas nesta semana');
    expect(counter.textContent).toBe('Semana 4/9');
  });

  it('semana vazia: "Semana 0/0" (CONT-04)', () => {
    render(<WeekCounter done={0} total={0} />);

    expect(screen.getByLabelText('0 de 0 tarefas concluídas nesta semana').textContent).toBe('Semana 0/0');
  });
});
