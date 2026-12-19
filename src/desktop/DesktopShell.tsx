import { useState } from 'react';
import type { User } from '../lib/types';
import { FindParkingDesktop, type FindParkingDesktopProps, type DesktopSavedProps } from './FindParkingDesktop';
import { SavedScreen } from '../screens/SavedScreen';
import { AboutDesktop } from './AboutDesktop';
import { AccountDesktop } from './AccountDesktop';
import { AddCarparkDialog } from '../components/AddCarparkDialog';
import { SiteNav, SiteNavSpacer } from '../components/sections/site-nav';
import { ABOUT_NAV_ITEMS } from '../components/sections/nav-items';
import { LINKS } from '../lib/links';
import { navigate, useNavigation } from '../lib/router';
import type { SignInProvider } from '../lib/nativeAuth';

type DesktopRoute = 'find' | 'saved' | 'about' | 'account';

// The shell's routes and their URLs. Any other path (a `/parking-near/` or
// `/carpark/` page) shows Find parking.
const ROUTE_PATH: Record<DesktopRoute, string> = {
  find: LINKS.findParking,
  saved: LINKS.saved,
  about: LINKS.about,
  account: LINKS.account,
};
const PATH_ROUTE: Record<string, DesktopRoute> = {
  ...Object.fromEntries(Object.entries(ROUTE_PATH).map(([route, path]) => [path, route as DesktopRoute])),
};
// Features, FAQ and Contact join the About menu when those pages exist.
const ABOUT_ITEMS = ABOUT_NAV_ITEMS.filter((item) => item.href === LINKS.about);

export type DesktopShellProps = {
  find: FindParkingDesktopProps;
  saved: DesktopSavedProps;
  user: User | null;
  savedItemCount: number;
  onSignIn: (provider?: SignInProvider) => void;
  onRequestSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
};

/**
 * Desktop/tablet shell (≥768px): a sticky top nav over a routed content area.
 * Find parking is a two-pane view; About/Account are peer routes.
 * All data + handlers are shared with the phone flow (passed down from App).
 */
export function DesktopShell({ find, saved, user, savedItemCount, onSignIn, onRequestSignOut, onDeleteAccount }: DesktopShellProps) {
  // The route is the URL: the header's links and the back button drive it.
  const nav = useNavigation();
  const route: DesktopRoute = PATH_ROUTE[nav.path] ?? 'find';
  const setRoute = (next: DesktopRoute) => {
    if (next !== route) navigate(ROUTE_PATH[next]);
  };
  const [addOpen, setAddOpen] = useState(false);

  return (
    <div className="psg" style={{ height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-0)', color: 'var(--text-1)' }}>
      <SiteNav
        current={ROUTE_PATH[route]}
        user={user}
        aboutItems={ABOUT_ITEMS}
        onAddCarpark={() => setAddOpen(true)}
      />
      <SiteNavSpacer />

      <AddCarparkDialog
        key={addOpen ? 'add-open' : 'add-closed'}
        open={addOpen}
        onClose={() => setAddOpen(false)}
        variant="modal"
        user={user}
      />

      {route === 'find' && (
        <FindParkingDesktop
          {...find}
          // Sign-in needs the privacy policy ticked, which lives on Account.
          onRequireSignIn={() => setRoute('account')}
          saved={saved}
          onOpenSaved={() => setRoute('saved')}
          onOpenAccount={() => setRoute('account')}
        />
      )}

      {route === 'saved' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <SavedScreen
              merged={saved.merged}
              destinationCount={saved.destinationCount}
              carparkCount={saved.carparkCount}
              onBack={() => setRoute('find')}
              onSearchDestination={(item) => {
                saved.onSearchDestination(item);
                setRoute('find');
              }}
              onOpenCarpark={(item) => {
                saved.onOpenCarpark(item);
                setRoute('find');
              }}
              onRemoveDestination={saved.onRemoveDestination}
              onUnsaveCarpark={saved.onUnsaveCarpark}
              onAddDestination={saved.onAddDestination}
              onGoFindCarpark={() => setRoute('find')}
            />
          </div>
        </div>
      )}

      {route === 'about' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <AboutDesktop />
        </div>
      )}

      {route === 'account' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <AccountDesktop
            user={user}
            savedItemCount={savedItemCount}
            onSignIn={onSignIn}
            onOpenSaved={() => setRoute('saved')}
            onRequestSignOut={onRequestSignOut}
            onDeleteAccount={onDeleteAccount}
          />
        </div>
      )}
    </div>
  );
}
