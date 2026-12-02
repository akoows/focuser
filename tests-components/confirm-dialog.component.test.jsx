import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '../src/components/ConfirmDialog';
import { getDeletionFocus, useConfirm } from '../src/components/useConfirm';
import GoalsPage from '../src/pages/GoalsPage';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{ width: 44, height: 44 }]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Trigger({ done, action, tone = 'danger' }) {
  const confirm = useConfirm();
  return <button onClick={() => confirm({
    title: 'Excluir livro?', message: 'O histórico será excluído.',
    confirmLabel: 'Excluir', tone,
  }, action).then(done)}>Abrir</button>;
}

async function begin(props = {}) {
  const done = vi.fn();
  const user = userEvent.setup();
  render(<ConfirmProvider><Trigger done={done} {...props} /></ConfirmProvider>);
  const trigger = screen.getByRole('button', { name: 'Abrir' });
  expect(screen.queryByRole('alertdialog')).toBeNull();
  await user.click(trigger);
  return { done, user, trigger, dialog: screen.getByRole('alertdialog', { name: 'Excluir livro?' }) };
}

it('opens with accessible title, description, danger treatment and initial safe focus', async () => {
  const { dialog } = await begin();
  expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe('O histórico será excluído.');
  expect(dialog.querySelector('[data-tone]').getAttribute('data-tone')).toBe('danger');
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Cancelar' }));
});

it('starts on the confirmation action for the normal tone and confirms by keyboard', async () => {
  const { user, done, dialog, trigger } = await begin({ tone: 'normal' });
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Excluir' }));
  await user.keyboard('{Enter}');
  expect(done).toHaveBeenCalledExactlyOnceWith(true);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it.each(['botão', 'Escape', 'fundo'])('cancels by %s and restores the trigger without calling the action', async method => {
  const action = vi.fn();
  const { user, done, dialog, trigger } = await begin({ action });
  if (method === 'botão') await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  if (method === 'Escape') await user.keyboard('{Escape}');
  if (method === 'fundo') {
    fireEvent.pointerDown(dialog);
    await act(async () => fireEvent.click(dialog));
  }
  expect(done).toHaveBeenCalledExactlyOnceWith(false);
  expect(action).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger);
});

it('wraps focus in both directions and does not let focus escape', async () => {
  const { user, dialog, trigger } = await begin();
  const safe = within(dialog).getByRole('button', { name: 'Cancelar' });
  const accept = within(dialog).getByRole('button', { name: 'Excluir' });
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(accept);
  await user.tab();
  expect(document.activeElement).toBe(safe);
  trigger.focus();
  expect(document.activeElement).toBe(safe);
});

it('ignores a second trigger and settles once, keeping buttons disabled while the action runs', async () => {
  let finish;
  const action = vi.fn(() => new Promise(resolve => { finish = resolve; }));
  const { user, dialog, done, trigger } = await begin({ action });
  fireEvent.click(trigger);
  await act(async () => {});
  expect(done).toHaveBeenCalledExactlyOnceWith(false);
  const accept = within(dialog).getByRole('button', { name: 'Excluir' });
  await user.click(accept);
  expect(accept.disabled).toBe(true);
  expect(within(dialog).getByRole('status').textContent).toBe('Aguarde…');
  fireEvent.click(accept);
  await user.keyboard('{Escape}');
  expect(action).toHaveBeenCalledTimes(1);
  expect(done).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  expect(done.mock.calls).toEqual([[false], [true]]);
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('keeps a goal on cancel and calls the original deletion only on confirmation', async () => {
  const goal = { id: 'g1', name: 'Ler', isActive: true, targetValue: 2, currentValue: 1 };
  let items = [goal];
  const source = { goals: { list: async () => ({ items }), remove: vi.fn(async () => { items = []; }) } };
  const layout = ({ children }) => children;
  const header = ({ title }) => <h1>{title}</h1>;
  const apiState = ({ children }) => children;
  const user = userEvent.setup();
  render(<ConfirmProvider><GoalsPage AppLayout={layout} PageHeader={header} ApiState={apiState} focuserApi={source} /></ConfirmProvider>);
  const opener = await screen.findByRole('button', { name: 'Excluir Ler' });
  await user.click(opener);
  expect(screen.getByRole('alertdialog', { name: 'Excluir a meta "Ler"?' })).toBeTruthy();
  await user.keyboard('{Escape}');
  expect(source.goals.remove).not.toHaveBeenCalled();
  await user.click(opener);
  await user.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(source.goals.remove).toHaveBeenCalledExactlyOnceWith('g1');
  expect(screen.queryByRole('button', { name: 'Excluir Ler' })).toBeNull();
});

function DeletionList({ items, onDelete }) {
  const confirm = useConfirm();
  return <section data-confirm-section aria-label="Itens">
    <div data-confirm-list>
      {items.map(item => <button key={item} data-confirm-item onClick={() => confirm({
        title: 'Excluir ' + item, tone: 'danger', returnFocusFallback: getDeletionFocus(),
      }, () => onDelete(item))}>{item}</button>)}
    </div>
  </section>;
}

it.each([
  [['A', 'B', 'C'], 'B', 'C'],
  [['A', 'B'], 'B', 'A'],
  [['A'], 'A', null],
])('restores deletion focus to the next, prior or empty section', async (list, selected, expected) => {
  function Fixture() {
    const [items, setItems] = useState(list);
    return <DeletionList items={items} onDelete={item => setItems(current => current.filter(value => value !== item))} />;
  }
  const user = userEvent.setup();
  render(<ConfirmProvider><Fixture /></ConfirmProvider>);
  await user.click(screen.getByRole('button', { name: selected }));
  await user.tab();
  await user.keyboard('{Enter}');
  const target = expected ? screen.getByRole('button', { name: expected }) : screen.getByRole('region', { name: 'Itens' });
  expect(document.activeElement).toBe(target);
  if (!expected) expect(target.getAttribute('tabindex')).toBe('-1');
});

it('closes on a failed deletion and restores the enabled trigger with the original error', async () => {
  const goal = { id: 'g1', name: 'Ler', isActive: true, targetValue: 2, currentValue: 1 };
  const remove = vi.fn(async () => { throw new Error('Falha conhecida da API'); });
  const user = userEvent.setup();
  render(<ConfirmProvider><GoalsPage AppLayout={({ children }) => children} PageHeader={() => null}
    ApiState={({ children }) => children} focuserApi={{ goals: { list: async () => ({ items: [goal] }), remove } }} /></ConfirmProvider>);
  const trigger = await screen.findByRole('button', { name: 'Excluir Ler' });
  await user.click(trigger);
  await user.tab();
  await user.keyboard('{Enter}');
  expect(remove).toHaveBeenCalledExactlyOnceWith('g1');
  expect(screen.getByRole('alert').textContent).toBe('Falha conhecida da API');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(trigger.disabled).toBe(false);
  expect(document.activeElement).toBe(trigger);
});

it('settles false once when the provider unmounts during a pending operation', async () => {
  let finish;
  const done = vi.fn();
  const user = userEvent.setup();
  const action = vi.fn(() => new Promise(resolve => { finish = resolve; }));
  const view = render(<ConfirmProvider><Trigger done={done} action={action} /></ConfirmProvider>);
  await user.click(screen.getByRole('button', { name: 'Abrir' }));
  await user.click(screen.getByRole('button', { name: 'Excluir' }));
  view.unmount();
  await act(async () => finish());
  expect(action).toHaveBeenCalledTimes(1);
  expect(done).toHaveBeenCalledExactlyOnceWith(false);
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

