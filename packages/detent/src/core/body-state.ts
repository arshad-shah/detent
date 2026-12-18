import { ATTR } from './constants';

/**
 * Ownership of the page-level state a drag needs.
 *
 * Two drags can overlap — a mouse in one list and a finger in another, or a
 * consumer driving a second element programmatically. Without refcounting, the
 * second lock saves the first's clobbered value and restores that on release,
 * leaving the page unselectable for good.
 *
 * The lock goes on `<body>` unless a binding names its own `lockTarget`. Each
 * target keeps its own count and its own saved value, so a scoped lock and a
 * page lock can overlap without either restoring the other's state.
 */

interface Lock {
  depth: number;
  restoreUserSelect: string;
}

const locks = new Map<HTMLElement, Lock>();

export function lockPage(target: HTMLElement = document.body): void {
  const lock = locks.get(target);
  if (lock) {
    lock.depth++;
    return;
  }
  locks.set(target, { depth: 1, restoreUserSelect: target.style.userSelect });
  target.style.userSelect = 'none';
  target.setAttribute(ATTR.dragging, '');
}

export function unlockPage(target: HTMLElement = document.body): void {
  const lock = locks.get(target);
  if (!lock) return;
  if (--lock.depth > 0) return;
  locks.delete(target);
  target.style.userSelect = lock.restoreUserSelect;
  target.removeAttribute(ATTR.dragging);
}

/** Diagnostic for tests. Not part of the public API. */
export function pageLockDepth(target: HTMLElement = document.body): number {
  return locks.get(target)?.depth ?? 0;
}
