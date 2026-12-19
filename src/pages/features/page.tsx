import type { User } from "@/lib/types";
import { isNative } from "@/lib/platform";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { PageHeader } from "@/components/sections/page-header";
import { DownloadCta } from "@/components/sections/download-cta";
import { StoreButtons } from "@/components/ui/store-buttons";
import { FeatureRows } from "./sections/feature-rows";

type PageProps = { user: User | null; onAddCarpark: () => void };

/** Features page: page header with store buttons, alternating feature rows with working app UI, closing download section and footer. */
export function FeaturesPage({ user, onAddCarpark }: PageProps) {
  return (
    <div className="features-page min-h-screen bg-ploy-background-primary">
      <SiteNav current="/features" user={user} onAddCarpark={onAddCarpark} />
      <main>
        <PageHeader
          title="Everything the app does, in plain words."
          intro="Real rates for thousands of carparks across Singapore, live free lots where they're published, and directions to the door."
        >
          {!isNative && <StoreButtons />}
        </PageHeader>
        <FeatureRows />
        {!isNative && <DownloadCta />}
      </main>
      <SiteFooter />
    </div>
  );
}
