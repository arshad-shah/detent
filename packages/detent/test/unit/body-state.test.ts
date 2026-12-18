import { beforeEach, describe, expect, it } from 'vitest';
import { lockPage, pageLockDepth, unlockPage } from '../../src/core/body-state';
import { ATTR } from '../../src/core/constants';

describe('page lock', () => {
  beforeEach(() => {
    while (pageLockDepth() > 0) unlockPage();
    document.body.style.userSelect = '';
    document.body.removeAttribute(ATTR.dragging);
  });

  it('marks the body while a drag is active', () => {
    lockPage();
    expect(document.body.style.userSelect).toBe('none');
    expect(document.body.hasAttribute(ATTR.dragging)).toBe(true);
  });

  it('restores what the host page had', () => {
    document.body.style.userSelect = 'text';
    lockPage();
    unlockPage();
    expect(document.body.style.userSelect).toBe('text');
    expect(document.body.hasAttribute(ATTR.dragging)).toBe(false);
  });

  it('holds the lock until the last drag releases it', () => {
    document.body.style.userSelect = 'text';
    lockPage();
    lockPage();
    unlockPage();
    expect(document.body.style.userSelect).toBe('none');
    expect(document.body.hasAttribute(ATTR.dragging)).toBe(true);
    unlockPage();
    expect(document.body.style.userSelect).toBe('text');
  });

  it('ignores an unbalanced release', () => {
    unlockPage();
    expect(pageLockDepth()).toBe(0);
  });
});

describe('scoped lock', () => {
  it('locks the given element and leaves <body> alone', () => {
    const box = document.createElement('div');
    box.style.userSelect = 'text';
    lockPage(box);
    expect(box.style.userSelect).toBe('none');
    expect(box.hasAttribute(ATTR.dragging)).toBe(true);
    expect(document.body.style.userSelect).toBe('');
    expect(document.body.hasAttribute(ATTR.dragging)).toBe(false);
    unlockPage(box);
    expect(box.style.userSelect).toBe('text');
    expect(box.hasAttribute(ATTR.dragging)).toBe(false);
  });

  it('counts each target on its own', () => {
    const box = document.createElement('div');
    lockPage(box);
    lockPage();
    unlockPage(box);
    expect(box.hasAttribute(ATTR.dragging)).toBe(false);
    expect(pageLockDepth()).toBe(1);
    expect(document.body.style.userSelect).toBe('none');
    unlockPage();
    expect(document.body.style.userSelect).toBe('');
  });
});
