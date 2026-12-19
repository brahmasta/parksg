import type { User } from "@/lib/types";
import { navigate } from "@/lib/router";
import { AddCarparkDialog } from "@/components/AddCarparkDialog";
import { AppPage } from "@/components/sections/app-page";

/** Add carpark page on the web (/add-carpark): the submit-for-review form (location, name, lots, rates, contact) in a panel, in the Features and Contact layout. Cancel goes back to Find parking. */
export function AddCarparkPage({ user }: { user: User | null }) {
  return (
    <AppPage
      current="/add-carpark"
      title="Add a carpark"
      intro="Missing one? Submit it for review."
      user={user}
      onAddCarpark={() => {}}
    >
      <div className="rounded-card bg-ploy-background-secondary p-6 sm:p-10">
        <AddCarparkDialog open variant="page" user={user} onClose={() => navigate("/search")} />
      </div>
    </AppPage>
  );
}
