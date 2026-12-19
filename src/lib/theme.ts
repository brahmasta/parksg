// Theme system — a preference the visitor picks, resolved to one of two
// palettes and applied as `data-theme` on <html>, which selects the matching
// token block in index.css:
//
//   light — the default: near-white canvas, white cards, mint and ink.
//   dark  — near-black, easier at night.
//
// The PREFERENCE adds a third value, 'auto', which follows the device:
// `prefers-color-scheme: dark` gives dark, anything else gives light. Auto is
// the default, because most people express "I want dark mode" through their
// OS setting and never open an app's settings screen. It stays live — flipping
// the device theme repaints immediately, no reload.
//
// The default preference is a DEPLOY-TIME choice: set `VITE_DEFAULT_THEME`
// (Vercel → Project → Settings → Environment Variables, or .env.local) to
// auto | light | dark and redeploy. Vite inlines VITE_* vars at build time; an
// unset or unrecognised value falls back to 'auto'.
//
// A visitor's own pick is stored in localStorage and always beats the default.
// The retired high-contrast 'sunlight' palette reads as 'light' wherever it is
// still stored or configured.
//
// A tiny inline script in index.html runs this same resolution before first
// paint, so the correct palette is on the document immediately (no flash).
// initTheme() re-applies it after boot — covering any document served without
// that script, e.g. an SSR-injected shell — and starts the OS-change listener.
import { persist } from './storage';

/** A palette that can actually be painted. */
export type Theme = 'light' | 'dark';

/** What the visitor chose. 'auto' resolves against the device setting. */
export type ThemePref = Theme | 'auto';

/** The palette 'auto' uses when the device is not in dark mode. */
const AUTO_LIGHT: Theme = 'light';

/** Order here is the order shown in the picker. */
export const THEME_OPTIONS: { id: ThemePref; label: string; blurb: string }[] = [
  {
    id: 'auto',
    label: 'Auto',
    blurb: 'Follows your device — dark at night if your phone is set that way.',
  },
  {
    id: 'light',
    label: 'Light',
    blurb: 'The standard look. Clear in daylight.',
  },
  {
    id: 'dark',
    label: 'Dark',
    blurb: 'Near-black. Less glare at night.',
  },
];

/** localStorage key holding the visitor's explicit pick, if any. */
export const STORAGE_KEY = 'psg:theme';

/** Kept in sync with the `<meta name="theme-color">` the browser chrome uses. */
const META_THEME_COLOR: Record<Theme, string> = {
  light: '#f9fafb',
  dark: '#12151a',
};

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function isThemePref(value: unknown): value is ThemePref {
  return value === 'auto' || value === 'light' || value === 'dark';
}

/** Read a stored or configured value, taking the retired 'sunlight' as light. */
function parsePref(value: unknown): ThemePref | null {
  if (value === 'sunlight') return 'light';
  return isThemePref(value) ? value : null;
}

/**
 * Preference used when the visitor has not picked one. Set
 * `VITE_DEFAULT_THEME` in the deploy environment to change it without a code
 * edit.
 */
export const DEFAULT_PREF: ThemePref = resolveDefaultPref();

function resolveDefaultPref(): ThemePref {
  const configured = import.meta.env.VITE_DEFAULT_THEME;
  return parsePref(configured) ?? 'auto';
}

/** True when the device asks for a dark UI. */
export function prefersDark(): boolean {
  try {
    return window.matchMedia(DARK_QUERY).matches;
  } catch {
    // No matchMedia (very old browser, some embedded webviews).
    return false;
  }
}

/** Turn a preference into the palette to paint. */
export function resolveTheme(pref: ThemePref): Theme {
  if (pref !== 'auto') return pref;
  return prefersDark() ? 'dark' : AUTO_LIGHT;
}

function readStored(): ThemePref | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return parsePref(raw);
  } catch {
    // Private mode, disabled storage, or a sandboxed iframe — not fatal.
    return null;
  }
}

/** The visitor's preference: their pick, else the deploy default. */
export function getPref(): ThemePref {
  return readStored() ?? DEFAULT_PREF;
}

/** The palette in effect right now. */
export function getTheme(): Theme {
  return resolveTheme(getPref());
}

const listeners = new Set<(pref: ThemePref, theme: Theme) => void>();

/** Subscribe to theme changes. Returns an unsubscribe function. */
export function subscribeTheme(
  fn: (pref: ThemePref, theme: Theme) => void,
): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function paint(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', META_THEME_COLOR[theme]);
}

function announce(): void {
  const pref = getPref();
  const theme = resolveTheme(pref);
  paint(theme);
  listeners.forEach((fn) => fn(pref, theme));
}

/** Record a preference, apply it, and notify subscribers. */
export function setPref(pref: ThemePref): void {
  try {
    persist(STORAGE_KEY, pref);
  } catch {
    // Non-fatal: the choice just won't survive a reload.
  }
  announce();
}

/**
 * One-tap dark toggle for the header. Explicitly picks dark or the readable
 * light palette — it does not return to 'auto', which stays available in the
 * Appearance picker.
 */
export function toggleDark(): void {
  setPref(getTheme() === 'dark' ? AUTO_LIGHT : 'dark');
}

/**
 * Apply the resolved theme and keep 'auto' live against the device setting.
 * Safe to call more than once; returns a teardown for the OS listener.
 */
export function initTheme(): () => void {
  announce();
  try {
    const mql = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      // Only 'auto' tracks the device; an explicit pick stays put.
      if (getPref() === 'auto') announce();
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  } catch {
    return () => {};
  }
}
