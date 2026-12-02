import { createContext, useContext } from 'react';

export const ConfirmContext = createContext(null);

export function useConfirm() {
  return useContext(ConfirmContext) ?? missingProvider;
}

function missingProvider() {
  throw new Error('useConfirm requer ConfirmProvider.');
}

export function getDeletionFocus(trigger = document.activeElement) {
  const section = trigger?.closest('[data-confirm-section], .app-page-motion');
  const list = trigger?.closest('[data-confirm-list]');
  const items = list ? [...list.querySelectorAll('[data-confirm-item]')] : [];
  const index = items.indexOf(trigger);
  const neighbors = index < 0 ? [] : [...items.slice(index + 1), ...items.slice(0, index).reverse()];
  return () => {
    const neighbor = neighbors.find(item => item.isConnected && !item.disabled && item.getClientRects().length);
    if (neighbor) return neighbor;
    if (!section?.isConnected) return null;
    section.setAttribute('tabindex', '-1');
    return section;
  };
}
