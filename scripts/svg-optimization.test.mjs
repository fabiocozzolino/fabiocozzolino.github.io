import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { optimize } from 'svgo';

// The scoped SVGO overrides replace its vulnerable selector dependencies.
// Exercise CSS matching and inlining across their major-version changes.
test('SVGO preserves styles when inlining a class selector', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><style>.highlight { fill: #ff0000 }</style><rect class="highlight" width="10" height="10"/></svg>';
  const { data } = optimize(svg, { multipass: true });
  assert.match(data, /<(?:rect|path)\b/);
  assert.match(data, /fill(?::|=")(?:red|#f00|#ff0000)/);
});

test('SVGO can process the blog SVG diagrams', async () => {
  const directory = 'public/assets/img';
  const files = (await readdir(directory)).filter((file) => file.endsWith('.svg'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const path = `${directory}/${file}`;
    const { data } = optimize(await readFile(path, 'utf8'), { path });
    assert.match(data, /<svg\b/, file);
  }
});
