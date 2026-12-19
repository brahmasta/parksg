import type { User } from "@/lib/types";
import { isNative } from "@/lib/platform";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { PageHeader } from "@/components/sections/page-header";
import { DownloadCta } from "@/components/sections/download-cta";
import { ContactForm } from "./sections/contact-form";

type PageProps = { user: User | null; onAddCarpark: () => void };

/** Contact page: page header, contact form with email and in-app reporting note, download section and footer. */
export function ContactPage({ user, onAddCarpark }: PageProps) {
  return (
    <div className="contact-page min-h-screen bg-ploy-background-primary">
      <SiteNav current="/contact" user={user} onAddCarpark={onAddCarpark} />
      <main>
        <PageHeader
          title="Say hello."
          intro="Found a wrong rate, hit a bug or have an idea? Send it over."
        />
        <ContactForm user={user} />
        {!isNative && <DownloadCta />}
      </main>
      <SiteFooter />
    </div>
  );
}
