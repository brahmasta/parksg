import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
// Fonts ship with the bundle (no Google Fonts request): Space Grotesk for
// headings and the wordmark, Plus Jakarta Sans for everything else.
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/plus-jakarta-sans';
import './index.css';
import { initTheme } from './lib/theme.ts';
import { applyPlatformClasses, isNative } from './lib/platform.ts';
import { installExternalLinkHandler } from './lib/openExternal.ts';
import { initNativeShell } from './lib/nativeShell.ts';
import { restoreNativeStorage } from './lib/storage.ts';
import { followLaunchUrl, listenForAppLinks } from './lib/deepLinks.ts';
import { installLinkRouting } from './lib/router.ts';
import App from './App.tsx';
import { AdminApp } from './admin/AdminApp.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';

// The /admin control panel is a separate top-level surface (Google-gated,
// server-authorized). Everything else is the public app.
const isAdmin = /^\/admin(\/|$)/.test(window.location.pathname);

// Google OAuth client ID, read at build time from .env (.env.local).
// Google's GSI script (initTokenClient) throws synchronously on an empty
// client_id, so when the env var is unset we pass a clearly-fake
// placeholder. lib/auth.ts intercepts signIn() in that state and pops an
// actionable error toast instead of letting the OAuth popup open.
const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || 'unset.apps.googleusercontent.com';

function boot() {
  // Re-assert the theme the inline script in index.html already applied, and
  // start the listener that keeps the 'auto' preference tracking the device's
  // light/dark setting. The re-assert is a no-op when the inline script ran, but
  // it covers any document served without it (an SSR-injected shell) and keeps
  // <meta name="theme-color"> in step. Lives for the page's lifetime, so the
  // teardown it returns is deliberately unused.
  initTheme();

  // Tag <html> with `native` + `ios`/`android` inside the Capacitor shells so CSS
  // can override per platform. No-op on the web.
  applyPlatformClasses();
  installExternalLinkHandler();
  initNativeShell();
  listenForAppLinks();
  // In-app links change the page without a reload. The admin panel is its own
  // surface and keeps normal links.
  if (!isAdmin) installLinkRouting();

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
          {isAdmin ? <AdminApp /> : <App />}
        </GoogleOAuthProvider>
      </ErrorBoundary>
    </StrictMode>,
  );
}

// Native: if the app was opened from a wheretopark.sg link, load that path
// instead. Otherwise put saves and settings back from Preferences (see
// lib/storage.ts) before anything reads localStorage. The splash screen stays
// up meanwhile. The web boots synchronously as before.
if (isNative) {
  void followLaunchUrl().then(async (leaving) => {
    if (leaving) return;
    await restoreNativeStorage();
    boot();
  });
} else boot();

// Register the service worker so the app is installable as a PWA. Prod-only
// — in dev the SW would shadow Vite's HMR. Registered after load so it never
// competes with first paint.
// Skipped in the native shells: assets ship inside the app bundle there.
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* non-fatal: app still works without offline support */
    });
  });
}

