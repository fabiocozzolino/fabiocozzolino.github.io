import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSENT_KEY, readConsent, setupAnalyticsConsent } from '../src/scripts/analytics-consent.ts';

class Element extends EventTarget {
  dataset = {};
  hidden = true;
  children = [];
  attributes = {};
  selectors = new Map();
  querySelector(selector) { return this.selectors.get(selector) ?? null; }
  setAttribute(name, value) { this.attributes[name] = value; }
  appendChild(child) { this.children.push(child); }
  remove() { this.removed = true; }
  focus() {}
  click() { this.dispatchEvent(new Event('click')); }
}

function fixture(initial = null) {
  const values = new Map(initial === null ? [] : [[CONSENT_KEY, initial]]);
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const panel = new Element();
  panel.dataset.siteToken = 'test-token';
  const accept = new Element(), deny = new Element(), close = new Element(), status = new Element();
  for (const [name, element] of Object.entries({ accept, deny, close, status })) {
    panel.selectors.set(`[data-analytics-${name}]`, element);
  }
  const preferences = new Element();
  const doc = new Element();
  doc.selectors.set('[data-analytics-consent]', panel);
  doc.selectors.set('[data-analytics-preferences]', preferences);
  doc.body = new Element();
  doc.createElement = () => new Element();
  const win = new EventTarget();
  win.localStorage = storage;
  let reloads = 0;
  win.location = { reload: () => { reloads++; } };
  setupAnalyticsConsent(doc, win);
  return { panel, accept, deny, close, status, preferences, doc, win, storage, reloads: () => reloads };
}

test('no beacon is loaded until explicit acceptance', () => {
  const f = fixture();
  assert.equal(f.panel.hidden, false);
  assert.equal(f.doc.body.children.length, 0);
  f.deny.click();
  assert.equal(f.storage.getItem(CONSENT_KEY), 'denied');
  assert.equal(f.doc.body.children.length, 0);
  f.preferences.click();
  f.accept.click();
  assert.equal(f.storage.getItem(CONSENT_KEY), 'granted');
  assert.equal(f.doc.body.children.length, 1);
  assert.equal(f.doc.body.children[0].attributes['data-cf-beacon'], '{"token":"test-token"}');
  f.preferences.click();
  f.accept.click();
  assert.equal(f.doc.body.children.length, 1);
});

test('saved choices are respected and withdrawal reloads without a grant', () => {
  const denied = fixture('denied');
  assert.equal(denied.panel.hidden, true);
  assert.equal(denied.doc.body.children.length, 0);
  const granted = fixture('granted');
  assert.equal(granted.doc.body.children.length, 1);
  granted.preferences.click();
  granted.deny.click();
  assert.equal(granted.storage.getItem(CONSENT_KEY), 'denied');
  assert.equal(granted.doc.body.children[0].removed, true);
  assert.equal(granted.reloads(), 1);
});

test('invalid or unavailable storage does not grant consent', () => {
  assert.equal(readConsent({ getItem() { throw new Error('blocked'); } }), null);
  const f = fixture('invalid');
  assert.equal(f.doc.body.children.length, 0);
  assert.equal(f.panel.hidden, false);
});

test('withdrawal in another tab stops analytics in this tab', () => {
  const f = fixture('granted');
  f.storage.setItem(CONSENT_KEY, 'denied');
  const event = new Event('storage');
  event.key = CONSENT_KEY;
  f.win.dispatchEvent(event);
  assert.equal(f.reloads(), 1);
  assert.equal(f.doc.body.children[0].removed, true);
});
