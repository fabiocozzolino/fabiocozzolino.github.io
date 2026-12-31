export const CONSENT_KEY = 'cf-analytics-consent-v1';
type Consent = 'granted' | 'denied';

export function readConsent(storage: Storage): Consent | null {
  try {
    const value = storage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function setupAnalyticsConsent(doc: Document = document, win: Window = window) {
  const panel = doc.querySelector<HTMLElement>('[data-analytics-consent]');
  const preferences = doc.querySelector<HTMLButtonElement>('[data-analytics-preferences]');
  const accept = panel?.querySelector<HTMLButtonElement>('[data-analytics-accept]');
  const deny = panel?.querySelector<HTMLButtonElement>('[data-analytics-deny]');
  const close = panel?.querySelector<HTMLButtonElement>('[data-analytics-close]');
  const status = panel?.querySelector<HTMLElement>('[data-analytics-status]');
  if (!panel || !preferences || !accept || !deny || !close || !status || panel.dataset.ready) return;
  panel.dataset.ready = 'true';

  const storedConsent = (): Consent | null => {
    try { return readConsent(win.localStorage); } catch { return null; }
  };
  let choice = storedConsent();
  let beacon: HTMLScriptElement | null = null;
  const loadBeacon = () => {
    if (beacon || !panel.dataset.siteToken) return;
    beacon = doc.createElement('script');
    beacon.type = 'module';
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: panel.dataset.siteToken }));
    doc.body.appendChild(beacon);
  };
  const show = (editing: boolean) => {
    panel.hidden = false;
    close.hidden = !editing;
    status.hidden = true;
    if (editing) deny.focus();
  };
  const hide = () => { panel.hidden = true; };
  const save = (next: Consent) => {
    choice = next;
    let saved = false;
    try {
      // Remove an old grant first so a failed write cannot preserve it on withdrawal.
      if (next === 'denied') win.localStorage.removeItem(CONSENT_KEY);
      win.localStorage.setItem(CONSENT_KEY, next);
      saved = true;
    } catch { /* The choice still applies to this page. */ }
    if (next === 'denied' && beacon) {
      beacon.remove();
      win.location.reload();
      return;
    }
    if (next === 'granted') loadBeacon();
    if (saved) {
      hide();
      preferences.focus({ preventScroll: true });
    } else {
      status.textContent = 'Your choice could not be saved in this browser.';
      status.hidden = false;
    }
  };

  accept.addEventListener('click', () => save('granted'));
  deny.addEventListener('click', () => save('denied'));
  preferences.addEventListener('click', () => show(true));
  close.addEventListener('click', () => { hide(); preferences.focus({ preventScroll: true }); });
  win.addEventListener('storage', (event) => {
    if (event.key !== CONSENT_KEY && event.key !== null) return;
    choice = storedConsent();
    if (choice !== 'granted' && beacon) {
      beacon.remove();
      win.location.reload();
    } else if (choice === 'granted') {
      loadBeacon();
      hide();
    } else if (choice === null) {
      show(false);
    } else {
      hide();
    }
  });
  preferences.hidden = false;
  if (choice === 'granted') loadBeacon();
  else if (choice === null) show(false);
}
