import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const script = readFileSync(new URL('../docs/assets/site-theme.js', import.meta.url), 'utf8');

function boot(storage) {
  const attrs = new Map();
  const element = {
    getAttribute: key => attrs.get(key),
    setAttribute: (key, value) => attrs.set(key, value),
    removeAttribute: key => attrs.delete(key),
  };
  const document = {
    documentElement: element, head: {appendChild() {}}, readyState: 'complete',
    querySelectorAll: () => [], createElement: () => element, dispatchEvent() {},
  };
  const window = {addEventListener() {}};
  vm.runInNewContext(script, {document, window, localStorage: storage, CustomEvent: class {}});
  return window.SiteTheme;
}

test('light preset restored when storage is entirely unavailable', () => {
  const deny = () => { throw new Error('storage blocked'); };
  const theme = boot({getItem: deny, setItem: deny});
  assert.equal(theme.get(), 'aqua');
  theme.toggle();
  assert.equal(theme.get(), 'midnight');
  theme.toggle();
  assert.equal(theme.get(), 'aqua');
  theme.apply('sepia');
  theme.toggle();
  theme.toggle();
  assert.equal(theme.get(), 'sepia');
});

test('dark startup restores saved light preset', () => {
  const stored = new Map([['site-theme', 'midnight'], ['site-theme-prev-light', 'forest']]);
  const theme = boot({getItem: k => stored.get(k), setItem: (k,v) => stored.set(k,v)});
  assert.equal(theme.get(), 'midnight');
  theme.toggle();
  assert.equal(theme.get(), 'forest');
});
