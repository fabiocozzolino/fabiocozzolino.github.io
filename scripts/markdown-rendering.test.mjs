import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const dist = process.env.SITE_DIST || 'dist';
const page = (slug) => readFile(path.join(dist, slug, 'index.html'), 'utf8');

test('legacy heading attributes do not appear in the article', async () => {
  const html = await page('keep-it-simple');
  assert.match(html, /<h3[^>]*>Simplicity is the most complex thing<\/h3>/);
  assert.match(html, /<h3[^>]*>Lets evolve your architecture<\/h3>/);
  assert.doesNotMatch(html, /\{\.headline\.hover-highlight/);
});

test('legacy update label is rendered as emphasis', async () => {
  const html = await page('a-little-and-simple-bindable-horizontal-scroll-view');
  assert.match(html, /<strong>UPDATE 12\.04\.2016:[^<]*ScrollView control<\/strong>/);
});

test('book challenge emphasis is rendered after the image', async () => {
  const html = await page('12-books-in-12-months');
  assert.match(html, /<strong>12 libri in 12 mesi<\/strong>/);
});

test('Azure steps remain a list with images and inline code', async () => {
  const html = await page('use-azure-functions-from-microsoft-blazor-app');
  const list = html.match(/<ol[^>]*>[\s\S]*?<\/ol>/)?.[0];
  assert.ok(list, 'Expected an ordered list');
  assert.equal((list.match(/<li(?:\s|>)/g) || []).length, 5);
  assert.equal((list.match(/<img(?:\s|>)/g) || []).length, 4);
  assert.match(list, /<code>Function App<\/code>/);
});
