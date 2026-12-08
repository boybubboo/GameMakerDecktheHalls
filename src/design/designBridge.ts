import type { Page } from './designTypes';

export interface DesignBridge {
  getPage: () => Page;
  transformPage: (fn: (page: Page) => Page) => void;
}

let current: DesignBridge | null = null;
const listeners = new Set<() => void>();

export function registerDesignBridge(bridge: DesignBridge): () => void {
  current = bridge;
  listeners.forEach((cb) => cb());
  return () => {
    if (current === bridge) current = null;
    listeners.forEach((cb) => cb());
  };
}

export function getDesignBridge(): DesignBridge | null {
  return current;
}

export function subscribeDesignBridge(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
