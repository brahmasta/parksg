import type { User } from "@/lib/types";
import { isNative } from "@/lib/platform";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { PageHeader } from "@/components/sections/page-header";
import { DownloadCta } from "@/components/sections/download-cta";
import { FaqGroups } from "./sections/faq-groups";

type PageProps = { user: User | null; onAddCarpark: () => void };

/** FAQ page: page header, grouped questions from FAQ_ITEMS with a contact card, download section and footer. FAQPage JSON-LD is passed from the route. */
export function FaqPage({ user, onAddCarpark }: PageProps) {
  return (
    <div className="faq-page min-h-screen bg-ploy-background-primary">
      <SiteNav current="/faq" user={user} onAddCarpark={onAddCarpark} />
      <main>
        <PageHeader
          title="Questions drivers ask."
          intro="Prices, free lots, accounts and privacy, answered."
        />
        <FaqGroups />
        {!isNative && <DownloadCta />}
      </main>
      <SiteFooter />
    </div>
  );
}
