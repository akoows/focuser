import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import Notice from '../src/components/Notice';

afterEach(cleanup);

it.each([['success', 'status'], ['warning', 'status'], ['error', 'alert'], ['info', 'status']])('renders %s with one announcement and a decorative icon', (variant, role) => {
  const { container } = render(<Notice variant={variant} title="Título">Mensagem</Notice>);
  expect(screen.getAllByRole(role)).toHaveLength(1);
  expect(screen.getByRole(role).textContent).toBe('TítuloMensagem');
  expect(container.querySelector('[data-variant]').getAttribute('data-variant')).toBe(variant);
  expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
});

it('supports action and dismissal without announcing the controls as part of the message', async () => {
  const act = vi.fn();
  const dismiss = vi.fn();
  const user = userEvent.setup();
  render(<Notice variant="error" action={<button onClick={act}>Tentar novamente</button>} onDismiss={dismiss}>Erro de carregamento</Notice>);
  expect(screen.getByRole('alert').textContent).toBe('Erro de carregamento');
  await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  await user.click(screen.getByRole('button', { name: 'Dispensar aviso' }));
  expect(act).toHaveBeenCalledTimes(1);
  expect(dismiss).toHaveBeenCalledTimes(1);
});

it('renders no DOM for an empty message', () => {
  const { container } = render(<Notice title="Título sem mensagem">{''}</Notice>);
  expect(container.childElementCount).toBe(0);
});

it('preserves an unannounced existing state and includes all 200 characters', () => {
  const message = 'A'.repeat(200);
  render(<Notice announce={null}>{message}</Notice>);
  expect(screen.getByText(message)).toBeTruthy();
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
});

