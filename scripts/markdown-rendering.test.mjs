import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { runInNewContext } from 'node:vm';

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
  const body = html.split('class="article-body"')[1];
  assert.ok(body, 'Expected article body');
  const list = body.match(/<ol[^>]*>[\s\S]*?<\/ol>/)?.[0];
  assert.ok(list, 'Expected an ordered list');
  assert.equal((list.match(/<li(?:\s|>)/g) || []).length, 5);
  assert.equal((list.match(/<img(?:\s|>)/g) || []).length, 4);
  assert.match(list, /<code>Function App<\/code>/);
});

test('article contents links point to rendered headings', async () => {
  const html = await page('CQRS-with-NET-and-AWS');
  const nav = html.match(/<nav aria-label="Article contents">([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav, 'Expected article contents');
  const links = [...nav.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.ok(links.length > 0);
  const body = html.split('class="article-body"')[1];
  assert.ok(body);
  for (const slug of links) assert.ok(body.includes(`id="${slug}"`), `Missing heading: ${slug}`);
});

test('article tags appear below the title and before the contents and body', async () => {
  const html = await page('CQRS-with-NET-and-AWS');
  const header = html.match(/<header class="article-header">([\s\S]*?)<\/header>/)?.[1];
  assert.ok(header);
  const title = header.indexOf('<h1>');
  const tags = header.indexOf('class="article-tags"');
  assert.ok(title >= 0 && tags > title);
  assert.match(header, /<li>CQRS<\/li>/);
  assert.ok(html.indexOf('class="article-sidebar"') > html.indexOf('class="article-header"'));
  assert.ok(html.indexOf('class="article-body"') > html.indexOf('class="article-sidebar"'));
});

test('Azure migration article renders the three architecture diagrams in context', async () => {
  const html = await page('migrate-your-monolith-to-azure');
  const body = html.split('class="article-body"')[1];
  assert.ok(body);
  const diagrams = [
    ['monolith-to-azure-modular-monolith.svg', 'What is a monolith?'],
    ['monolith-to-azure-strangler.svg', 'The Strangler Fig pattern'],
    ['monolith-to-azure-microservices.svg', 'Are microservices always the answer?'],
  ];
  let previous = -1;
  for (const [file, heading] of diagrams) {
    const position = body.indexOf(file);
    assert.ok(position > body.indexOf(heading), `Missing diagram after ${heading}`);
    assert.ok(position > previous, `Unexpected diagram order: ${file}`);
    assert.match(await readFile(path.join(dist, 'assets/img', file), 'utf8'), /<svg[\s>]/);
    previous = position;
  }
  assert.match(body, /Architecture and organization need to evolve together/);
});

test('organization section includes the deployment and release cadence diagram', async () => {
  const html = await page('migrate-your-monolith-to-azure');
  const body = html.split('class="article-body"')[1];
  const section = body?.split('Rethink your organization')[1]?.split('Are microservices always the answer?')[0];
  assert.ok(section);
  assert.match(section, /monolith-to-azure-deployment-cadence\.svg/);
  assert.match(section, /Prescription team/);
  assert.doesNotMatch(section, /Patient team/i);
  const svg = await readFile(path.join(dist, 'assets/img/monolith-to-azure-deployment-cadence.svg'), 'utf8');
  assert.match(svg, /Prescription team/);
  assert.match(svg, /Prescription service/);
  assert.doesNotMatch(svg, /Patient team/i);
  assert.match(svg, /One shared cadence/);
  assert.match(svg, /Faster cadence/);
  assert.match(svg, /Slower cadence/);
});

test('articles include an opt-in giscus discussion after the article body', async () => {
  const html = await page('migrate-your-monolith-to-azure');
  const body = html.indexOf('class="article-body"');
  const comments = html.indexOf('class="article-comments"');
  assert.ok(body >= 0 && comments > body);
  const section = html.slice(comments, html.indexOf('</section>', comments));
  assert.match(section, /data-repo="fabiocozzolino\/fabiocozzolino.github.io"/);
  assert.match(section, /data-category="Announcements"/);
  assert.match(section, /<button[^>]*>Load comments<\/button>/);
  assert.match(section, /https:\/\/github.com\/fabiocozzolino\/fabiocozzolino.github.io\/discussions/);
  assert.doesNotMatch(html, /<script[^>]+src="https:\/\/giscus.app\/client.js"/);
});

test('YouTube is loaded only on request and the privacy policy is linked', async () => {
  const article = await page('post-of-the-year-2023');
  assert.match(article, /data-youtube-id="aYWEvBgjtnM"/);
  assert.match(article, /Load YouTube video/);
  assert.doesNotMatch(article, /<iframe[^>]+(?:youtube|youtu\.be)/i);
  assert.match(article, /href="\/privacy\/"/);
  const policy = await page('privacy');
  assert.match(policy, /Privacy Policy/);
  for (const service of ['GitHub Pages', 'giscus', 'YouTube']) assert.ok(policy.includes(service));
  assert.match(policy, /href="https:\/\/www.garanteprivacy.it\//);
});

test('the YouTube player is created only after the load button is clicked', async () => {
  const html = await page('post-of-the-year-2023');
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  const script = scripts.find((match) => match[1].includes('youtube-nocookie.com/embed/'))?.[1];
  assert.ok(script, 'Expected the bundled YouTube loader');
  let click, created = 0, replacement, focused = false;
  const button = {
    dataset: { youtubeId: 'aYWEvBgjtnM', videoTitle: 'Example' },
    addEventListener: (event, handler) => { if (event === 'click') click = handler; },
    closest: () => ({ replaceWith: (frame) => { replacement = frame; } }),
  };
  const document = {
    querySelectorAll: () => [button],
    addEventListener: () => {},
    createElement: (tag) => { assert.equal(tag, 'iframe'); created++; return { focus: () => { focused = true; } }; },
  };
  runInNewContext(script, { document });
  assert.equal(created, 0);
  assert.ok(click);
  click();
  assert.equal(created, 1);
  assert.equal(replacement.src, 'https://www.youtube-nocookie.com/embed/aYWEvBgjtnM?autoplay=1');
  assert.equal(replacement.title, 'Example');
  assert.ok(focused);
});
