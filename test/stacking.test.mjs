// The stacking order of the layers, read from the CSS: the list of a value picker opened from a modal must cover that modal.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = read('tokens.css');
const components = read('components.css');

const token = (name) => Number(tokens.match(new RegExp(`${name}:\\s*(\\d+)`))[1]);

/** The z-index of the rule whose selector is exactly `selector` */
function zIndex(selector) {
  const rule = components.match(new RegExp(`(?:^|\\})\\s*${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `no rule for ${selector}`);
  const value = rule[1].match(/z-index:\s*([^;]+);/)?.[1];
  assert.ok(value, `no z-index on ${selector}`);
  const [, name, add = '0'] = value.match(/var\((--[\w-]+)\)(?:\s*\+\s*(\d+))?/);
  return token(name) + Number(add);
}

test('the picker is above a modal and its scrim, and below toasts', () => {
  assert.ok(zIndex('.picker') > zIndex('.modal'));
  assert.ok(zIndex('.picker') > zIndex('.modal-scrim'));
  assert.ok(zIndex('.picker') < token('--z-toast'));
  // z-index needs a positioned element to make the stacking context
  assert.match(components, /\.picker\s*\{[^}]*position:\s*fixed/);
});

test('a tooltip is above everything else, placed against the window', () => {
  assert.ok(zIndex('.tooltip') > token('--z-toast'));
  assert.ok(zIndex('.tooltip') > zIndex('.modal'));
  assert.match(components, /\.tooltip\s*\{[^}]*position:\s*fixed/);
});

test('the picker layer covers the safe area, which its menu stays inside', () => {
  const rule = components.match(/\.picker\s*\{([^}]*)\}/)[1];
  for (const side of ['top', 'right', 'bottom', 'left']) assert.match(rule, new RegExp(`env\\(safe-area-inset-${side}`));
});
