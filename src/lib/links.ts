import { ANDROID_LINK, APP_LINK, IOS_LINK } from './appStore';

/**
 * Shared destinations. Every call to action reads from here so the store
 * links and the in-app paths change in one place. The store links are the
 * site's own /ios and /android redirects (vercel.json), which is where the
 * marketing links are counted.
 */
export const LINKS = {
  appStore: IOS_LINK,
  googlePlay: ANDROID_LINK,
  /** Sends each phone to its own store. */
  app: APP_LINK,
  /** Search and results. */
  findParking: '/search',
  saved: '/saved',
  about: '/about',
  account: '/account',
  features: '/features',
  faq: '/faq',
  contact: '/contact',
  /** How to use the site from an AI assistant. */
  assistants: '/assistants',
  /** The public MCP server (docs/public-mcp.md). */
  mcpUrl: 'https://wheretopark.sg/mcp',
  map3d: '/beta',
  privacy: '/privacy',
  email: 'contact@wheretopark.sg',
  parkingNear: (slug: string) => `/parking-near/${slug}`,
} as const;

/** Brand media, served from public/media. */
export const MEDIA_URLS = {
  appleLogo: '/media/apple-logo.svg',
  googlePlayLogo: '/media/google-play-logo.svg',
  heroCarpark: '/media/hero-carpark.webp',
  circlingRamp: '/media/circling-ramp.webp',
  evCharging: '/media/ev-charging.webp',
  arrivalWalk: '/media/arrival-walk.webp',
} as const;
