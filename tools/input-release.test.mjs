import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('  // ---- 8方向バーチャルパッド'), html.indexOf('  // ---- アクションボタン'));
test('only the latest direction repeats, and only until release or interruption', () => {
  const make = dx => ({
    dataset: { dx, dy: '0' },
    addEventListener(type, fn, opt) {
      if (['pointerup', 'pointercancel', 'lostpointercapture'].includes(type)) assert.equal(opt, true);
      this[type] = fn;
    },
  });
  const right = make('1'), left = make('-1'), window = make(), document = make();
  document.querySelectorAll = () => [right, left];
  let timer = null, allowed = true;
  const steps = [];
  const Game = { canInput: () => allowed, playerAction: ({ dx }) => steps.push(dx) };
  runInNewContext(source, { Game, window, document, CONFIG: { REPEAT_MS: 160 },
    setInterval(fn, ms) { assert.equal(ms, 160); assert.equal(timer, null); return timer = fn; },
    clearInterval(id) { assert.equal(id, timer); timer = null; },
  });
  const first = { pointerId: 1, pointerType: 'touch', preventDefault() {} };
  const second = { ...first, pointerId: 2 };
  right.pointerdown(first);
  const old = timer;
  left.pointerdown(second); old(); window.pointerup(first); timer();
  assert.deepEqual(steps, [1, -1, -1]);
  window.pointerup(second);
  assert.equal(timer, null);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'pagehide', 'orientationchange']) {
    right.pointerdown(first); window[type](first);
    assert.equal(timer, null, type);
  }
  left.pointerdown(second); document.hidden = true; document.visibilitychange(); assert.equal(timer, null);
  right.pointerdown(first); allowed = false; timer(); assert.equal(timer, null);
  allowed = true; left.pointerdown(second); Game.stopRepeat(); assert.equal(timer, null);
});
