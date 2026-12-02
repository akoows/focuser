import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { activateModalFocus } from '../utils/modalFocus';
import Notice from './Notice';
import './ConfirmDialog.css';

import { ConfirmContext } from './useConfirm';

export function ConfirmProvider({ children }) {
  const pending = useRef(null);
  const [request, setRequest] = useState(null);
  const [busy, setBusy] = useState(false);

  const ask = useCallback((options, action) => {
    if (pending.current) return Promise.resolve(false);
    return new Promise((resolve, reject) => {
      const next = {
        options, action, resolve, reject,
        trigger: options.returnFocus ?? document.activeElement,
        accepted: false,
      };
      pending.current = next;
      setRequest(next);
    });
  }, []);

  useLayoutEffect(() => () => {
    const current = pending.current;
    pending.current = null;
    current?.resolve(false);
  }, []);

  const decide = useCallback(async (accepted) => {
    const current = pending.current;
    if (!current || current.accepted) return;

    current.accepted = true;
    if (current.trigger?.isConnected === false) accepted = false;
    let failure;
    try {
      if (accepted && current.action) {
        setBusy(true);
        await current.action();
      }
    } catch (error) {
      failure = { error };
    } finally {
      if (pending.current === current) {
        // Keep the lock until the committed close so repeated clicks cannot queue another request.
        current.result = { accepted, failure };
        setBusy(false);
        setRequest(null);
      }
    }
  }, []);

  useLayoutEffect(() => {
    const current = pending.current;
    if (!request && current?.result) {
      const { accepted, failure } = current.result;
      pending.current = null;
      if (failure) current.reject(failure.error);
      else current.resolve(accepted);
    }
  }, [request]);

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {request && <ConfirmDialog request={request} busy={busy} onDecision={decide} />}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({ request, busy, onDecision }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const backdropDown = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const { title, message, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', tone = 'normal' } = request.options;
  const destructive = tone === 'danger';

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    // The top layer allows this dialog to cover existing CSS-based drawers and modals.
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
    const returnTarget = () => {
      const { trigger, options } = request;
      if (trigger?.isConnected && !trigger.disabled && trigger.getClientRects().length) return trigger;
      return options.returnFocusFallback?.();
    };
    const release = activateModalFocus(dialog, {
      initialFocus: destructive ? cancelRef.current : confirmRef.current,
      onEscape: () => onDecision(false),
    });
    return () => {
      if (dialog.close) dialog.close();
      else dialog.removeAttribute('open');
      release();
      const owner = dialog.ownerDocument;
      // React can re-enable or remove the trigger later in this same commit.
      queueMicrotask(() => {
        if (owner.activeElement === owner.body || dialog.contains(owner.activeElement)) returnTarget()?.focus();
      });
    };
  }, [destructive, onDecision, request]);

  useLayoutEffect(() => {
    if (busy) dialogRef.current.focus();
  }, [busy]);

  return createPortal(
    <dialog ref={dialogRef} className="confirm-dialog" role="alertdialog" aria-modal="true"
      aria-labelledby={titleId} aria-describedby={descriptionId} tabIndex={-1}
      onCancel={event => { event.preventDefault(); onDecision(false); }}
      onPointerDown={event => { backdropDown.current = event.target === event.currentTarget; }}
      onClick={event => {
        if (backdropDown.current && event.target === event.currentTarget) onDecision(false);
        backdropDown.current = false;
      }}>
      <section className="confirm-dialog-panel card" data-tone={tone}>
        <h2 id={titleId}>{title}</h2>
        {message
          ? <p id={descriptionId}>{message}</p>
          : <p id={descriptionId} className="sr-only">Confirme ou cancele esta ação.</p>}
        <div className="confirm-dialog-actions">
          <button ref={cancelRef} type="button" disabled={busy} onClick={() => onDecision(false)}>{cancelLabel}</button>
          <button ref={confirmRef} type="button" className="confirm-dialog-accept" disabled={busy} onClick={() => onDecision(true)}>{confirmLabel}</button>
        </div>
        {busy && <Notice>Aguarde…</Notice>}
      </section>
    </dialog>,
    document.body,
  );
}
