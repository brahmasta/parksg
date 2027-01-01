import * as React from "react";
import { Search, LocateFixed, MapPin, LoaderCircle, X } from "lucide-react";
import { cva } from "class-variance-authority";
import {
  autocomplete,
  newSessionToken,
  placeDetails,
  SUGGEST_DEBOUNCE_MS,
  type PlaceSuggestion,
} from "@/lib/api/googlePlaces";
import { getCurrentCoords, NEAR_ME_LABEL } from "@/lib/geolocation";
import { inSingapore } from "@/lib/geo";
import { navigate } from "@/lib/router";
import { searchHref, type SearchPlace } from "@/lib/searchUrl";
import { cn } from "@/lib/utils";

const shell = cva(
  "search-box relative flex items-center gap-2 rounded-[1.25rem] border bg-ploy-neutral-primary-s0 text-ploy-text-primary transition-[border-color,box-shadow] focus-within:border-ploy-accent-secondary focus-within:ring-4 focus-within:ring-ploy-accent-primary/35",
  {
    variants: {
      size: {
        hero: "h-16 border-transparent pl-5 pr-2 shadow-[0_30px_80px_-30px_var(--ploy-shadow-color)] sm:h-[4.5rem] sm:pl-6",
        compact: "h-12 border-ploy-border-primary pl-4 pr-1.5",
      },
    },
    defaultVariants: { size: "hero" },
  },
);

/** A picked place: coordinates are always known. `via` says how it was picked. */
export type PickedPlace = Required<SearchPlace> & { address?: string };

export type SearchBoxProps = {
  size?: "hero" | "compact";
  defaultValue?: string;
  /** Called with the picked place. Without it, the box navigates to /search. */
  onPick?: (dest: PickedPlace, via: "place_pick" | "near_me") => void;
  autoFocus?: boolean;
  className?: string;
};

/**
 * The working carpark search: an ARIA combobox with live place suggestions
 * (the app's Google Places search, one session token per pick), keyboard
 * support, and a "Use my location" button. Picking a place calls `onPick` or
 * opens /search with the place in the URL. Sizes: hero (homepage, tall,
 * shadowed) and compact (results toolbar).
 */
export function SearchBox({ size = "hero", defaultValue = "", onPick, autoFocus, className }: SearchBoxProps) {
  const id = React.useId();
  const [value, setValue] = React.useState(defaultValue);
  const [items, setItems] = React.useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const [busy, setBusy] = React.useState<"" | "suggest" | "place" | "locate">("");
  const [error, setError] = React.useState("");
  const session = React.useRef(newSessionToken());
  const inputRef = React.useRef<HTMLInputElement>(null);

  // The field follows the place being shown when that changes from outside.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => setValue(defaultValue), [defaultValue]);

  // Debounced suggestions while typing.
  React.useEffect(() => {
    const q = value.trim();
    if (q.length < 2 || q === defaultValue) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setBusy("suggest");
      try {
        const list = await autocomplete(q, session.current, ctrl.signal);
        setItems(list);
        setActive(list.length ? 0 : -1);
        setOpen(true);
      } catch {
        /* aborted, or the lookup failed: typing and Enter still work */
      } finally {
        setBusy((b) => (b === "suggest" ? "" : b));
      }
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value, defaultValue]);

  const go = (dest: PickedPlace, via: "place_pick" | "near_me") => {
    setOpen(false);
    setValue(dest.label);
    session.current = newSessionToken();
    if (onPick) onPick(dest, via);
    // The visitor's own position stays out of the address bar.
    else if (via === "near_me") navigate("/search", { via, place: dest });
    else navigate(searchHref(dest), { via });
  };

  const pick = async (item: PlaceSuggestion) => {
    setBusy("place");
    setError("");
    const place = await placeDetails(item.placeId, session.current).catch(() => null);
    setBusy("");
    if (!place) {
      setError("We couldn't find that place. Try another name.");
      return;
    }
    go({ label: item.primary, lat: place.lat, lng: place.lng, address: place.address }, "place_pick");
  };

  const locate = () => {
    setBusy("locate");
    setError("");
    getCurrentCoords().then(
      ({ latitude, longitude }) => {
        setBusy("");
        if (!inSingapore(latitude, longitude)) {
          setError("wheretopark.sg covers carparks in Singapore only. Type a place in Singapore instead.");
          return;
        }
        go({ label: NEAR_ME_LABEL, lat: latitude, lng: longitude }, "near_me");
      },
      () => {
        setBusy("");
        setError("Location is off. Type a place instead.");
      },
    );
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items[active]) pick(items[active]);
    else if (items[0]) pick(items[0]);
    else if (value.trim().length >= 2) navigate(searchHref({ label: value.trim() }), { via: "typed" });
  };

  const hero = size === "hero";
  const listId = `${id}-list`;

  return (
    <form role="search" onSubmit={onSubmit} className={cn("relative w-full", className)}>
      <div className={shell({ size })}>
        {busy === "suggest" || busy === "place" ? (
          <LoaderCircle className={cn("shrink-0 animate-spin text-ploy-accent-secondary", hero ? "size-6" : "size-5")} aria-hidden="true" />
        ) : (
          <Search className={cn("shrink-0 text-ploy-text-secondary", hero ? "size-6" : "size-5")} aria-hidden="true" />
        )}
        <label htmlFor={`${id}-input`} className="sr-only">
          Where are you going?
        </label>
        <input
          ref={inputRef}
          id={`${id}-input`}
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 && items[active] ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          enterKeyHint="search"
          value={value}
          placeholder="Where are you going?"
          data-track="search_box"
          onChange={(e) => {
            setValue(e.target.value);
            setError("");
          }}
          onFocus={(e) => {
            if (items.length) setOpen(true);
            if (value === defaultValue && defaultValue) e.currentTarget.select();
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          className={cn(
            // 16px or more, so iOS does not zoom the page on focus.
            "min-w-0 flex-1 self-stretch bg-transparent font-medium placeholder:text-ploy-text-secondary/80 focus:outline-none focus-visible:!outline-none",
            hero ? "text-lg sm:text-xl" : "text-base",
          )}
        />
        {value && (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => {
              setValue("");
              setItems([]);
              inputRef.current?.focus();
            }}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-ploy-text-secondary hover:bg-ploy-neutral-primary-s3 focus-visible:bg-ploy-neutral-primary-s3 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={locate}
          disabled={busy === "locate"}
          data-track="use_my_location"
          className={cn(
            "flex shrink-0 cursor-pointer items-center gap-2 rounded-[0.9rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ploy-accent-secondary",
            hero
              ? "h-12 bg-ploy-accent-primary px-3 text-ploy-text-on-accent-primary hover:bg-ploy-accent-primary/85 sm:h-14 sm:px-5"
              : "h-10 bg-ploy-neutral-primary-s3 px-3 text-sm text-ploy-text-primary hover:bg-ploy-neutral-primary-s4",
          )}
        >
          {busy === "locate" ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <LocateFixed className="size-5" aria-hidden="true" />
          )}
          <span className={cn(hero ? "hidden sm:inline" : "hidden md:inline")}>Use my location</span>
          <span className={cn("sr-only", hero ? "sm:hidden" : "md:hidden")}>Use my location</span>
        </button>
      </div>

      {open && items.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-[1.25rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-1.5 text-left shadow-[0_30px_60px_-25px_var(--ploy-shadow-color)]"
        >
          {items.map((item, i) => (
            <li
              key={item.placeId}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(item)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-[0.9rem] px-3 py-3",
                i === active && "bg-ploy-accent-primary-50",
              )}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ploy-neutral-primary-s3 text-ploy-accent-secondary-700">
                <MapPin className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ploy-text-primary">{item.primary}</span>
                {item.secondary && <span className="block truncate text-sm text-ploy-text-secondary">{item.secondary}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className={cn("mt-2 text-sm font-medium", hero ? "text-ploy-text-inverse" : "text-ploy-text-secondary")}>
          {error}
        </p>
      )}
    </form>
  );
}
