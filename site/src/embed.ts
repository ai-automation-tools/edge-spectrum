import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { setTheme } from './theme';

/**
 * The suite embed contract, v2. Opened as `?embed=1` inside a frame (the Suite app
 * switcher), Edge Spectrum hides the chrome the shell replaces (the source bar and
 * the Light | Dark switch), says `ready`, reports every `route`, takes the shell's
 * `theme`, and hands the shell its shortcuts (`key`: Alt+S, Alt+0…9).
 *
 * Who may be the shell: a parent **on this page's own host** (another port), which is
 * how Suite frames its apps, at localhost on the PC and at the tailnet name on a phone.
 * There is no allow-list to keep: a page on another site can still frame this one,
 * but it is never posted to and never listened to.
 */
type ShellMessage =
  | { type: 'ready'; app: 'edge-spectrum' }
  | { type: 'route'; path: string }
  | { type: 'key'; key: string };

type WindowLike = {
  parent: unknown;
  location: { search: string; hostname: string; ancestorOrigins?: ArrayLike<string> };
  document: { referrer: string };
};

/**
 * The shell's origin: the parent's, when framed with `?embed=1` and the browser names
 * it (Chromium and Safari in `ancestorOrigins`, Firefox only in the referrer) and it is
 * on this page's host. Otherwise null, and the page behaves as if standalone.
 */
export function shellOrigin(win: WindowLike): string | null {
  if (win.parent === win || new URLSearchParams(win.location.search).get('embed') !== '1') return null;
  let origin = win.location.ancestorOrigins?.[0];
  if (!origin || origin === 'null') {
    try { origin = new URL(win.document.referrer).origin; } catch { return null; }
  }
  try {
    return new URL(origin).hostname === win.location.hostname ? origin : null;
  } catch {
    return null;
  }
}

/** The shell shortcut in a key press (Alt+S → 's', Alt+0…9 → the digit), or null. */
export function shellKey(e: Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'code'>): string | null {
  if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return null;
  if (e.code === 'KeyS') return 's';
  return /^Digit\d$/.test(e.code) ? e.code.slice(5) : null;
}

export const SHELL = typeof window === 'undefined' ? null : shellOrigin(window);
export const EMBED = SHELL !== null;

function tellShell(msg: ShellMessage) {
  if (SHELL) window.parent.postMessage({ suite: 1, contract: 2, ...msg }, SHELL);
}

/** The shell side of the app: `ready` once, `route` on every navigation, theme in, shortcuts out. */
export function useSuiteEmbed() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (!EMBED) return;
    tellShell({ type: 'ready', app: 'edge-spectrum' });
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { suite?: unknown; type?: unknown; value?: unknown } | null;
      if (e.source !== window.parent || e.origin !== SHELL || d?.suite !== 1 || d.type !== 'theme') return;
      if (d.value === 'light' || d.value === 'dark') setTheme(d.value);
    };
    const onKey = (e: KeyboardEvent) => {
      const key = shellKey(e);
      if (!key) return;
      e.preventDefault();
      tellShell({ type: 'key', key });
    };
    window.addEventListener('message', onMessage);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    tellShell({ type: 'route', path: pathname + search + hash });
  }, [pathname, search, hash]);
}
