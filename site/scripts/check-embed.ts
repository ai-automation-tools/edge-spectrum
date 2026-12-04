/**
 * Self-check for src/embed.ts — the suite embed contract talks only to a shell on
 * this page's own host, and forwards only the shell's shortcuts.
 * Run: npm run check:embed
 */
import assert from 'node:assert/strict';
import { shellKey, shellOrigin } from '../src/embed';

const SUITE = 'http://localhost:9005';
const framed = (init: { search?: string; ancestor?: string; referrer?: string; hostname?: string; self?: boolean } = {}) => {
  const win = {
    parent: {} as unknown,
    location: {
      search: init.search ?? '?embed=1',
      hostname: init.hostname ?? 'localhost',
      ancestorOrigins: init.ancestor === undefined ? undefined : [init.ancestor],
    },
    document: { referrer: init.referrer ?? '' },
  };
  if (init.self) win.parent = win;
  return win;
};

assert.equal(shellOrigin(framed({ ancestor: SUITE })), SUITE);
assert.equal(shellOrigin(framed({ referrer: `${SUITE}/#edge-spectrum` })), SUITE, 'Firefox: from the referrer');
assert.equal(shellOrigin(framed({ ancestor: 'http://desktop-om0vt6l', hostname: 'desktop-om0vt6l' })), 'http://desktop-om0vt6l', 'the tailnet name');
assert.equal(shellOrigin(framed({ ancestor: 'https://evil.test' })), null, 'another site is never the shell');
assert.equal(shellOrigin(framed({ ancestor: 'null' })), null);
assert.equal(shellOrigin(framed({})), null, 'no way to tell the parent: standalone');
assert.equal(shellOrigin(framed({ ancestor: SUITE, search: '' })), null, 'framed without ?embed=1');
assert.equal(shellOrigin(framed({ ancestor: SUITE, self: true })), null, 'not framed');

const k = (code: string, mods: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey', boolean>> = { altKey: true }) =>
  shellKey({ altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, code, ...mods });
assert.equal(k('KeyS'), 's');
assert.equal(k('Digit0'), '0');
assert.equal(k('Digit7'), '7');
assert.equal(k('KeyS', {}), null);
assert.equal(k('Digit1', { altKey: true, ctrlKey: true }), null);
assert.equal(k('Digit1', { altKey: true, shiftKey: true }), null);
assert.equal(k('Numpad1'), null);

console.log('check:embed OK');
