import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { LINKS, MEDIA_URLS } from "@/lib/links";
import { isNative } from "@/lib/platform";

/** A store logo drawn in the badge's own text colour, so it stays visible in both themes and on photo sections. */
function StoreLogo({ src }: { src: string }) {
  const mask = `url(${src}) center / contain no-repeat`;
  return <span aria-hidden="true" className="block size-5 bg-ploy-text-inverse" style={{ mask, WebkitMask: mask }} />;
}

const badge =
  "store-buttons__badge group inline-flex h-14 items-center gap-3 rounded-button border px-5 transition-[background-color,border-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary";

/**
 * The site's main call to action: App Store and Google Play buttons (ink fill)
 * plus an optional "Use it on the web" link to /search. `tone` default for
 * light sections, inverse for dark or photo sections. `showWeb` toggles the web
 * link. `align` start or center. Renders nothing inside the iOS and Android
 * apps, which have no use for a download button.
 */
export function StoreButtons({
  tone = "default",
  showWeb = true,
  align = "start",
  className,
}: {
  tone?: "default" | "inverse";
  showWeb?: boolean;
  align?: "start" | "center";
  className?: string;
}) {
  if (isNative) return null;
  const storeTone =
    tone === "inverse"
      ? "border-ploy-text-inverse bg-ploy-text-inverse text-ploy-text-primary hover:bg-ploy-accent-primary hover:border-ploy-accent-primary"
      : "border-ploy-background-inverse bg-ploy-background-inverse text-ploy-text-inverse hover:bg-ploy-neutral-inverse-s3";
  // On the light (inverse-tone) badge the logos sit inside an ink disc.
  const logoWrap =
    tone === "inverse"
      ? "flex size-8 items-center justify-center rounded-full bg-ploy-background-inverse"
      : "flex size-8 items-center justify-center";

  return (
    <div
      className={cn(
        "store-buttons flex flex-wrap items-center gap-3",
        align === "center" && "justify-center",
        className,
      )}
    >
      <a
        href={LINKS.appStore}
        target="_blank"
        rel="noopener"
        data-track="app_store_badge"
        className={cn(badge, storeTone)}
        aria-label="Download wheretopark.sg on the App Store"
      >
        <span className={logoWrap}>
          <StoreLogo src={MEDIA_URLS.appleLogo} />
        </span>
        <span className="flex flex-col items-start leading-none">
          <span className="text-xs font-medium opacity-75">Download on the</span>
          <span className="font-heading text-lg font-semibold tracking-tight">App Store</span>
        </span>
      </a>
      <a
        href={LINKS.googlePlay}
        target="_blank"
        rel="noopener"
        data-track="play_store_badge"
        className={cn(badge, storeTone)}
        aria-label="Get wheretopark.sg on Google Play"
      >
        <span className={logoWrap}>
          <StoreLogo src={MEDIA_URLS.googlePlayLogo} />
        </span>
        <span className="flex flex-col items-start leading-none">
          <span className="text-xs font-medium opacity-75">Get it on</span>
          <span className="font-heading text-lg font-semibold tracking-tight">Google Play</span>
        </span>
      </a>
      {showWeb && (
        <a
          href={LINKS.findParking}
          data-track="use_on_web"
          className={cn(
            badge,
            tone === "inverse"
              ? "border-ploy-border-inverse text-ploy-text-inverse hover:border-ploy-accent-primary hover:text-ploy-accent-primary"
              : "border-ploy-border-primary bg-ploy-neutral-primary-s0 text-ploy-text-primary hover:border-ploy-accent-secondary hover:text-ploy-accent-secondary-700",
          )}
        >
          <Globe className="size-5" aria-hidden="true" />
          <span className="flex flex-col items-start leading-none">
            <span className="text-xs font-medium opacity-75">No download needed</span>
            <span className="font-heading text-lg font-semibold tracking-tight">Use it on the web</span>
          </span>
        </a>
      )}
    </div>
  );
}
