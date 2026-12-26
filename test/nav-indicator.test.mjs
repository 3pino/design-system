// The sliding background of the nav bar, read from the CSS: without a placed indicator the selected item keeps its own
// background (an older NavBar, or nothing selected), and in forced colors it stays on the item.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const components = readFileSync(new URL('../src/components.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Every rule as { selectors, body, media }, one level of @media deep */
function rules(css, media = '') {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    const head = css.slice(i, open).trim();
    let depth = 1;
    let end = open + 1;
    for (; depth > 0; end += 1) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    const body = css.slice(open + 1, end - 1);
    if (head.startsWith('@media')) out.push(...rules(body, head));
    else if (!head.startsWith('@')) out.push({ selectors: head.split(',').map((s) => s.trim()), body, media });
    i = end;
  }
  return out;
}

const all = rules(components);
const indicatorOn = '.nav-bar .nav-bar-indicator-on ~ .nav-bar-item.nav-bar-item-selected';

test('the item loses its own background only while the indicator stands behind it', () => {
  const removed = all.filter((r) => /background:\s*none/.test(r.body) && r.selectors.some((s) => s.includes('.nav-bar-item-selected')));
  assert.deepEqual(removed.map((r) => r.selectors), [[indicatorOn]]);
  // Not shown by itself: an indicator that was never placed (or an older NavBar, with none) changes nothing
  assert.ok(all.some((r) => r.media === '' && r.selectors.includes('.nav-bar-indicator') && /display:\s*none/.test(r.body)));
});

test('in forced colors the selection stays on the item', () => {
  const forced = all.filter((r) => r.media.includes('forced-colors: active'));
  assert.ok(forced.some((r) => r.selectors.includes(indicatorOn) && /background:\s*Highlight/.test(r.body)));
  assert.ok(forced.some((r) => r.selectors.includes('.nav-bar .nav-bar-indicator.nav-bar-indicator-on') && /display:\s*none/.test(r.body)));
  // Same specificity as the rule that removes the background, so it has to come after it
  const removal = all.findIndex((r) => r.media === '' && r.selectors.includes(indicatorOn));
  const highlight = all.findIndex((r) => r.media.includes('forced-colors: active') && r.selectors.includes(indicatorOn));
  assert.ok(removal >= 0 && highlight > removal);
});

test('the indicator slides only when motion is not reduced', () => {
  const sliding = all.filter((r) => /transition:\s*transform/.test(r.body) && r.selectors.some((s) => s.includes('nav-bar-indicator')));
  assert.equal(sliding.length, 1);
  assert.equal(sliding[0].media, '@media (prefers-reduced-motion: no-preference)');
});
