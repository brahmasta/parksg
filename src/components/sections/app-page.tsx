import * as React from "react";
import type { User } from "@/lib/types";
import { Container } from "@/components/ui/typography";
import { PageHeader } from "./page-header";
import { SiteFooter } from "./site-footer";
import { SiteNav } from "./site-nav";

/**
 * Layout for the app's own pages on the web (Saved, About, Account): the site nav, the same large page header as Features and Contact, the page body in a reading column, then the footer. `actions` sit under the intro.
 */
export function AppPage({
  current,
  title,
  intro,
  actions,
  user,
  onAddCarpark,
  wide = false,
  children,
}: {
  /** Use the full container width (for a two-column body) instead of the reading column. */
  wide?: boolean;
  current: string;
  title: string;
  intro?: string;
  actions?: React.ReactNode;
  user: User | null;
  onAddCarpark: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="app-page min-h-screen bg-ploy-background-primary">
      <SiteNav current={current} user={user} onAddCarpark={onAddCarpark} />
      <main>
        <PageHeader title={title} intro={intro}>
          {actions}
        </PageHeader>
        <section className="bg-ploy-background-primary pb-24 lg:pb-32">
          <Container>
            <div className={wide ? "app-page__body" : "app-page__body max-w-3xl"}>{children}</div>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
