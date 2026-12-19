import { useState } from "react";
import { Bookmark, ChevronRight, Cloud, LogOut, ShieldCheck, Star } from "lucide-react";
import type { User } from "@/lib/types";
import { signInProviders, type SignInProvider } from "@/lib/nativeAuth";
import { AppPage } from "@/components/sections/app-page";
import { DeleteAccountSection } from "@/components/DeleteAccountSection";
import { IconAppleLogo, IconGoogleG } from "@/components/icons";
import { PrivacyConsent } from "@/components/PrivacyConsent";
import { ThemePicker } from "@/components/ThemePicker";
import { Button } from "@/components/ui/button";
import { Heading, Text } from "@/components/ui/typography";

const APP_VERSION = "v0.4.2";

const PERKS = [
  { icon: Bookmark, title: "Saved carparks", sub: "Bookmark a carpark from any results screen." },
  { icon: Star, title: "Saved destinations", sub: "Name favourites like Office or Mum's place, then search in one tap." },
  { icon: Cloud, title: "Synced recents", sub: "Recent searches follow you across iPhone and web." },
];

export type AccountPageProps = {
  user: User | null;
  onAddCarpark: () => void;
  /** Saved destinations plus saved carparks. */
  savedItemCount: number;
  onSignIn: (provider?: SignInProvider) => void;
  onOpenSaved: () => void;
  onRequestSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
};

/**
 * Account page on the web, in the Features and Contact layout. Signed out: the sign-in panel (privacy tick-box, then Google, plus Apple where offered) beside what signing in unlocks. Signed in: profile, a link to Saved, sign out and account deletion. Appearance (theme) sits in the side column either way.
 */
export function AccountPage({
  user,
  onAddCarpark,
  savedItemCount,
  onSignIn,
  onOpenSaved,
  onRequestSignOut,
  onDeleteAccount,
}: AccountPageProps) {
  const [agreed, setAgreed] = useState(false);

  return (
    <AppPage current="/account" title="Account" user={user} onAddCarpark={onAddCarpark} wide>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="min-w-0 rounded-card bg-ploy-background-secondary p-6 sm:p-10 lg:col-span-7 lg:p-12">
          {user ? (
            <>
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-ploy-accent-primary font-heading text-2xl font-semibold text-ploy-text-on-accent-primary"
                >
                  {user.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <Heading size="md" className="truncate">
                    {user.name}
                  </Heading>
                  <Text size="sm" className="mt-1 truncate">
                    {user.email}
                  </Text>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ploy-accent-primary-100 px-3 py-1 text-xs font-semibold text-ploy-text-primary">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-ploy-accent-secondary" />
                  Synced
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenSaved}
                data-track="saved_open"
                className="mt-8 flex w-full cursor-pointer items-center gap-4 rounded-[1.25rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-4 text-left transition-colors hover:border-ploy-accent-secondary focus-visible:border-ploy-accent-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary sm:p-5"
              >
                <span
                  aria-hidden="true"
                  className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ploy-neutral-primary-s3 text-ploy-text-primary"
                >
                  <Bookmark className="size-5 fill-current" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-lg font-semibold tracking-tight text-ploy-text-primary">Saved</span>
                  <span className="mt-0.5 block text-sm text-ploy-text-secondary">
                    {savedItemCount === 0
                      ? "Bookmark carparks and name destinations to find them here"
                      : `${savedItemCount} item${savedItemCount === 1 ? "" : "s"} · destinations + carparks`}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-ploy-text-secondary" aria-hidden="true" />
              </button>

              <Button variant="secondary" size="lg" className="mt-6 w-full" onClick={onRequestSignOut} data-track="sign_out">
                <LogOut aria-hidden="true" />
                Sign out
              </Button>

              <DeleteAccountSection
                providerName={user.provider === "apple" ? "Apple" : "Google"}
                onDelete={onDeleteAccount}
              />

              <Text size="xs" className="mt-6">
                wheretopark.sg · {APP_VERSION}
              </Text>
            </>
          ) : (
            <>
              <Heading size="md">Save carparks and destinations across devices</Heading>
              <Text className="mt-4">
                Sign in so your favourites and recent searches follow you between iPhone and the web.
              </Text>
              <div className="account-consent mt-6">
                <PrivacyConsent checked={agreed} onChange={setAgreed} />
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:max-w-sm">
                {signInProviders.map((provider) => (
                  <Button
                    key={provider}
                    variant="ink"
                    size="lg"
                    disabled={!agreed}
                    onClick={() => onSignIn(provider)}
                    data-track={`sign_in_${provider}`}
                  >
                    {provider === "apple" ? (
                      <IconAppleLogo size={20} />
                    ) : (
                      <span className="flex size-6 items-center justify-center rounded-full bg-white">
                        <IconGoogleG size={16} />
                      </span>
                    )}
                    Continue with {provider === "apple" ? "Apple" : "Google"}
                  </Button>
                ))}
              </div>
              <Text size="sm" className="mt-8 flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  We store your saved carparks and destinations, never your location history or payment details.
                </span>
              </Text>
            </>
          )}
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-5">
          <div className="rounded-card border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-6 sm:p-8">
            <Heading as="h2" size="sm">
              Appearance
            </Heading>
            <div className="mt-5">
              <ThemePicker />
            </div>
          </div>

          {!user && (
            <div className="rounded-card bg-ploy-accent-primary-100 p-6 sm:p-8">
              <Heading as="h2" size="sm">
                What you'll unlock
              </Heading>
              <ul className="mt-5 space-y-5">
                {PERKS.map(({ icon: Icon, title, sub }) => (
                  <li key={title} className="flex items-start gap-3">
                    <Icon className="mt-1 size-5 shrink-0 text-ploy-text-primary" aria-hidden="true" />
                    <span>
                      <span className="block font-semibold text-ploy-text-primary">{title}</span>
                      <span className="mt-0.5 block text-sm text-ploy-text-secondary">{sub}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </AppPage>
  );
}
