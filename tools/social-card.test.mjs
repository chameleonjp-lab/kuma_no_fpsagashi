import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const url = 'https://chameleonjp-lab.github.io/kuma_no_fpsagashi/';
test('GitHub Pages supplies canonical, share and matching large social metadata', () => {
 assert.ok(html.includes('<link rel="canonical" href="' + url + '">'));
 assert.ok(html.includes('<meta property="og:url" content="' + url + '">'));
 for (const attribute of ['property="og:image"', 'name="twitter:image"']) {
  assert.ok(html.includes('<meta ' + attribute + ' content="' + url + 'social-card.jpg">'));
 }
 assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
 assert.ok(/GAME_URL:\s*'https:\/\/chameleonjp-lab\.github\.io\/kuma_no_fpsagashi\/'/.test(html));
 assert.equal(readFileSync(new URL('../social-card.jpg', import.meta.url)).readUInt16BE(0), 0xffd8);
});
