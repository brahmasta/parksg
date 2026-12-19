import { LINKS } from "@/lib/links";

export type NavItem = { label: string; href: string; track?: string };

/** The app's own destinations, shown beside the logo. */
export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: "Find parking", href: LINKS.findParking, track: "nav_find_parking" },
  { label: "Saved", href: LINKS.saved, track: "nav_saved" },
];

/** Grouped under the "About" menu on desktop; listed in full on mobile. */
export const ABOUT_NAV_ITEMS: NavItem[] = [
  { label: "About", href: LINKS.about, track: "nav_about" },
  { label: "Features", href: LINKS.features, track: "nav_features" },
  { label: "FAQ", href: LINKS.faq, track: "nav_faq" },
  { label: "Contact", href: LINKS.contact, track: "nav_contact" },
];
