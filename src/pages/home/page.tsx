import { lazy, Suspense } from "react";
import { SiteNav } from "@/components/sections/site-nav";
import type { User } from "@/lib/types";
import { HomeHero } from "./sections/hero";

const HomeBelowFold = lazy(() => import("./below-fold"));

/**
 * The homepage: search-first hero, then the story of finding parking,
 * features, privacy, data sources, popular areas, FAQ and download.
 */
export function HomePage({ user, onAddCarpark }: { user: User | null; onAddCarpark: () => void }) {
  return (
    <div className="home min-h-screen bg-ploy-background-primary">
      <SiteNav overlay current="/" user={user} onAddCarpark={onAddCarpark} downloadHref="#download" />
      <main>
        <HomeHero />
        <Suspense fallback={null}>
          <HomeBelowFold />
        </Suspense>
      </main>
    </div>
  );
}
