import type { User } from "@/lib/types";
import { isNative } from "@/lib/platform";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { PageHeader } from "@/components/sections/page-header";
import { DownloadCta } from "@/components/sections/download-cta";
import { AssistantGuide } from "./sections/assistant-guide";

type PageProps = { user: User | null; onAddCarpark: () => void };

/** AI assistants page: page header, the MCP address and how to use it (AssistantGuide), download section and footer. */
export function AssistantsPage({ user, onAddCarpark }: PageProps) {
  return (
    <div className="assistants-page min-h-screen bg-ploy-background-primary">
      <SiteNav current="/assistants" user={user} onAddCarpark={onAddCarpark} />
      <main>
        <PageHeader
          title="Ask your AI assistant where to park."
          intro="wheretopark.sg has an MCP server. Add it to an assistant like Claude and it can look up carparks, estimated prices and live free lots for you."
        />
        <AssistantGuide />
        {!isNative && <DownloadCta />}
      </main>
      <SiteFooter />
    </div>
  );
}
