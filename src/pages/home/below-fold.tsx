import { HomeTheLoop } from "./sections/the-loop";
import { HomeHowItWorks } from "./sections/how-it-works";
import { HomeFeatures } from "./sections/features";
import { HomeEvCharging } from "./sections/ev-charging";
import { HomePrivacy } from "./sections/privacy";
import { HomeAreas } from "./sections/areas";
import { HomeFaqPreview } from "./sections/faq-preview";
import { DownloadCta } from "@/components/sections/download-cta";
import { SiteFooter } from "@/components/sections/site-footer";

/**
 * Everything on the homepage under the hero. Loaded as its own chunk, with the
 * scroll-reveal library, so the hero and its search box paint first.
 */
export default function HomeBelowFold() {
  return (
    <>
      <HomeTheLoop />
      <HomeHowItWorks />
      <HomeFeatures />
      <HomeEvCharging />
      <HomePrivacy />
      <HomeAreas />
      <HomeFaqPreview />
      <DownloadCta />
      <SiteFooter />
    </>
  );
}
