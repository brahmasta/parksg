import * as React from "react";
import { Menu, Moon, Sun, User as UserIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { LINKS } from "@/lib/links";
import { isNative } from "@/lib/platform";

/** The Add carpark page on the web; the apps open the same form as a sheet. */
const ADD_CARPARK_PATH = "/add-carpark";
import { toggleDark } from "@/lib/theme";
import { useTheme } from "@/hooks/useTheme";
import type { User } from "@/lib/types";
import { ABOUT_NAV_ITEMS, MAIN_NAV_ITEMS, type NavItem } from "./nav-items";

export type SiteNavProps = {
  /** Start transparent with light text over a hero photo; solid after scrolling. */
  overlay?: boolean;
  /** Path of the current page, to mark its link. */
  current?: string;
  user?: User | null;
  /** Opens the Add carpark dialog. The item is hidden without it. */
  onAddCarpark?: () => void;
  /**
   * Called for every in-site link before the browser follows it. Call
   * `event.preventDefault()` to handle the navigation in the app.
   */
  onNavigate?: (href: string, event: React.MouseEvent<HTMLAnchorElement>) => void;
  mainItems?: NavItem[];
  aboutItems?: NavItem[];
  /** Where "Get the app" goes: `#download` on pages with that band. */
  downloadHref?: string;
};

/**
 * Site header, fixed to the top (64px, 72px from lg). Logo home link, the
 * app's own items (Find parking, Saved, Add carpark), an "About" menu holding
 * About, Features, FAQ and Contact, then the dark-mode toggle, the account
 * button and a mint "Get the app". Below lg everything moves into a full-width
 * menu panel.
 */
export function SiteNav({
  overlay = false,
  current,
  user = null,
  onAddCarpark,
  onNavigate,
  mainItems = MAIN_NAV_ITEMS,
  aboutItems = ABOUT_NAV_ITEMS,
  downloadHref = LINKS.app,
}: SiteNavProps) {
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [aboutOpen, setAboutOpen] = React.useState(false);
  const aboutRef = React.useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDark = theme === "dark";

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The About menu closes on Escape and on a press anywhere outside it.
  React.useEffect(() => {
    if (!aboutOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAboutOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!aboutRef.current?.contains(e.target as Node)) setAboutOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [aboutOpen]);

  const light = overlay && !scrolled && !open;
  const aboutActive = aboutItems.some((i) => i.href === current);

  const go = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    setAboutOpen(false);
    onNavigate?.(href, e);
  };

  const linkClass = (active: boolean) =>
    cn(
      "rounded-button px-4 py-2 text-sm font-semibold transition-colors",
      light
        ? "text-ploy-text-inverse hover:text-ploy-accent-primary"
        : active
          ? "bg-ploy-neutral-primary-s3 text-ploy-text-primary"
          : "text-ploy-text-secondary hover:text-ploy-text-primary",
    );

  const iconButton = cn(
    "inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors",
    light
      ? "border-ploy-border-inverse text-ploy-text-inverse hover:border-ploy-accent-primary hover:text-ploy-accent-primary"
      : "border-ploy-border-primary bg-ploy-neutral-primary-s0 text-ploy-text-secondary hover:border-ploy-accent-secondary hover:text-ploy-accent-secondary-700",
  );

  const themeToggle = (
    <button
      type="button"
      onClick={toggleDark}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      data-track="theme_toggle"
      className={iconButton}
    >
      {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  );

  const accountActive = current === LINKS.account;
  const accountButton = (
    <a
      href={LINKS.account}
      onClick={go(LINKS.account)}
      aria-label="Account"
      aria-current={accountActive ? "page" : undefined}
      data-track="nav_account"
      className={cn(
        iconButton,
        accountActive && !light && "border-ploy-accent-secondary text-ploy-accent-secondary-700",
      )}
    >
      {user ? (
        <span className="font-heading text-sm font-semibold tracking-tight text-ploy-text-primary">
          {user.initials}
        </span>
      ) : (
        <UserIcon className="size-[18px]" />
      )}
    </a>
  );

  return (
    <header
      className={cn(
        "site-nav fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300",
        light
          ? "on-photo border-b border-transparent bg-transparent"
          : "border-b border-ploy-border-primary bg-ploy-neutral-primary-s0",
      )}
    >
      <div className="flex h-16 w-full items-center justify-between gap-6 px-5 sm:px-8 lg:h-[72px]">
        <a
          href="/"
          onClick={go("/")}
          aria-label="wheretopark.sg home"
          data-track="nav_home_wordmark"
          className="site-nav__home flex min-h-10 items-center rounded-button"
        >
          <Logo tone={light ? "inverse" : "default"} />
        </a>

        <nav aria-label="Main" className="site-nav__links hidden items-center gap-1 lg:flex">
          {mainItems.map((item) => {
            const active = current === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={go(item.href)}
                aria-current={active ? "page" : undefined}
                data-track={item.track}
                className={linkClass(active)}
              >
                {item.label}
              </a>
            );
          })}
          {!isNative ? (
            <a
              href={ADD_CARPARK_PATH}
              onClick={go(ADD_CARPARK_PATH)}
              aria-current={current === ADD_CARPARK_PATH ? "page" : undefined}
              data-track="nav_add_carpark"
              className={linkClass(current === ADD_CARPARK_PATH)}
            >
              Add carpark
            </a>
          ) : (
            onAddCarpark && (
              <button
                type="button"
                onClick={onAddCarpark}
                data-track="nav_add_carpark"
                className={cn(linkClass(false), "cursor-pointer")}
              >
                Add carpark
              </button>
            )
          )}
          {aboutItems.length === 1 ? (
            <a
              href={aboutItems[0].href}
              onClick={go(aboutItems[0].href)}
              aria-current={aboutActive ? "page" : undefined}
              data-track={aboutItems[0].track}
              className={linkClass(aboutActive)}
            >
              {aboutItems[0].label}
            </a>
          ) : (
            // Opens on click or tap, on hover, and when a link inside it is
            // reached with the keyboard.
            <div
              ref={aboutRef}
              className="relative"
              onMouseEnter={() => setAboutOpen(true)}
              onMouseLeave={() => setAboutOpen(false)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAboutOpen(false);
              }}
            >
              <button
                type="button"
                aria-expanded={aboutOpen}
                aria-controls="site-nav-about"
                onClick={() => setAboutOpen((v) => !v)}
                className={cn(linkClass(aboutActive), "cursor-pointer")}
              >
                About
              </button>
              <div
                id="site-nav-about"
                hidden={!aboutOpen}
                className="absolute top-full left-0 pt-2"
              >
                <div className="flex min-w-48 flex-col rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-1.5 shadow-[0_12px_30px_-10px_var(--ploy-shadow-color)]">
                  {aboutItems.map((item) => {
                    const active = current === item.href;
                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={go(item.href)}
                        aria-current={active ? "page" : undefined}
                        data-track={item.track}
                        className={cn(
                          "rounded-[0.625rem] px-3.5 py-2.5 text-sm font-semibold transition-colors",
                          active
                            ? "bg-ploy-neutral-primary-s3 text-ploy-text-primary"
                            : "text-ploy-text-secondary hover:bg-ploy-neutral-primary-s2 hover:text-ploy-text-primary focus-visible:bg-ploy-neutral-primary-s2 focus-visible:text-ploy-text-primary",
                        )}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </nav>

        <div className="site-nav__actions hidden items-center gap-2 lg:flex">
          {themeToggle}
          {accountButton}
          {!isNative && (
            <ButtonLink href={downloadHref} variant="primary" size="sm" data-track="nav_get_app">
              Get the app
            </ButtonLink>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="site-nav-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className={cn(
            "site-nav__toggle inline-flex size-10 items-center justify-center rounded-button lg:hidden",
            light ? "text-ploy-text-inverse" : "text-ploy-text-primary",
          )}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div
          id="site-nav-menu"
          className="site-nav__menu max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-ploy-border-primary bg-ploy-neutral-primary-s0 px-5 pt-3 pb-6 lg:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col">
            {mainItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={go(item.href)}
                aria-current={current === item.href ? "page" : undefined}
                data-track={item.track}
                className="font-heading border-b border-ploy-border-primary py-4 text-2xl font-semibold tracking-tight text-ploy-text-primary"
              >
                {item.label}
              </a>
            ))}
            {!isNative ? (
              <a
                href={ADD_CARPARK_PATH}
                onClick={go(ADD_CARPARK_PATH)}
                aria-current={current === ADD_CARPARK_PATH ? "page" : undefined}
                data-track="nav_add_carpark"
                className="font-heading border-b border-ploy-border-primary py-4 text-2xl font-semibold tracking-tight text-ploy-text-primary"
              >
                Add carpark
              </a>
            ) : (
              onAddCarpark && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onAddCarpark();
                  }}
                  data-track="nav_add_carpark"
                  className="font-heading cursor-pointer border-b border-ploy-border-primary py-4 text-left text-2xl font-semibold tracking-tight text-ploy-text-primary"
                >
                  Add carpark
                </button>
              )
            )}
            {aboutItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={go(item.href)}
                aria-current={current === item.href ? "page" : undefined}
                data-track={item.track}
                className="font-heading border-b border-ploy-border-primary py-4 text-2xl font-semibold tracking-tight text-ploy-text-primary"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-5 flex items-center gap-2">
            {themeToggle}
            {accountButton}
            {!isNative && (
              <ButtonLink
                href={downloadHref}
                variant="primary"
                className="flex-1"
                data-track="nav_get_app"
                onClick={() => setOpen(false)}
              >
                Get the app
              </ButtonLink>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/** Reserves the fixed header's height on pages where content starts below it. */
export function SiteNavSpacer({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("h-16 shrink-0 lg:h-[72px]", className)} />;
}

