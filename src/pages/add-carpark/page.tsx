import type { User } from "@/lib/types";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { PageHeader } from "@/components/sections/page-header";
import { AddCarparkForm } from "./sections/add-carpark-form";

/** Add carpark page on the web (/add-carpark): page header, the submit-for-review form beside its notes, and the footer. */
export function AddCarparkPage({ user }: { user: User | null }) {
  return (
    <div className="add-carpark-page min-h-screen bg-ploy-background-primary">
      <SiteNav current="/add-carpark" user={user} />
      <main>
        <PageHeader title="Add a carpark" intro="Missing one? Submit it for review." />
        <AddCarparkForm user={user} />
      </main>
      <SiteFooter />
    </div>
  );
}
