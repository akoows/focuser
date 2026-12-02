import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Field, IconButton } from '../src/components/UiPrimitives.jsx';
import NumberInput from '../src/components/NumberInput.jsx';

afterEach(cleanup);

describe('pilot primitives', () => {
  it.each(['primary', 'secondary', 'ghost', 'danger'])('renders the %s button variant', variant => {
    render(<Button variant={variant}>Salvar</Button>);
    expect(screen.getByRole('button', { name: 'Salvar' }).classList.contains('button-' + variant)).toBe(true);
  });

  it('reports selection and busy state, and skips loading buttons when tabbing', async () => {
    render(<><Button loading>Salvando</Button><Button selected>Selecionado</Button></>);
    expect(screen.getByRole('button', { name: 'Salvando' }).getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('button', { name: 'Salvando' }).disabled).toBe(true);
    await userEvent.tab();
    expect(document.activeElement.getAttribute('aria-pressed')).toBe('true');
  });

  it('names the icon action, supports keyboard focus and blocks disabled clicks', async () => {
    const clicked = vi.fn();
    render(<><IconButton label="Editar"><svg aria-hidden="true" /></IconButton><IconButton label="Excluir" disabled onClick={clicked} /></>);
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Editar' }));
    expect(document.activeElement.title).toBe('Editar');
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(clicked).not.toHaveBeenCalled();
  });

  it('associates a field with its label, help and error and preserves disabled state', () => {
    render(<Field label="Livro" help="Título completo" error="Campo obrigatório" disabled>{props => <input {...props} className="pilot-field" />}</Field>);
    const field = screen.getByRole('textbox', { name: 'Livro' });
    expect(field.disabled).toBe(true);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id).textContent)).toEqual(['Título completo', 'Campo obrigatório']);
  });

  it('uses the new NumberInput class with native focus and the existing stepper behavior', async () => {
    const change = vi.fn();
    render(<Field label="Carga">{props => <NumberInput {...props} aria-label="Carga" className="pilot-number" value="25" onValueChange={change} />}</Field>);
    const input = screen.getByRole('spinbutton', { name: 'Carga' });
    expect(input.closest('.pilot-number')).toBeTruthy();
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Diminuir Carga' }));
    await userEvent.keyboard('{Enter}');
    expect(change).toHaveBeenCalledWith('24');
    await userEvent.tab();
    expect(document.activeElement).toBe(input);
  });
});
