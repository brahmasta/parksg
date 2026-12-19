/**
 * Founder note for the About page. Shared by the mobile AboutScreen and
 * desktop AboutDesktop so the personal story only lives in one place.
 */

export const FOUNDER_NOTE_TITLE = 'Why I built this';

export const FOUNDER_NOTE: string[] = [
  'Thanks for visiting wheretopark.sg! I’m Bram. I’ve called Singapore home for 16 years, but only started driving about four years ago.',
  'Almost every drive came with the same small worry: where am I going to park? Dropping my kids off at a football match, heading somewhere new, or just trying to dodge a painfully expensive carpark for a cheaper one around the corner. Rates are scattered across HDB, URA and private operators, and you usually only see them on a signboard after you’ve committed to the ramp.',
  'I work in tech as a product manager, and AI now makes it possible to try ideas out quickly. So I set out to solve my own problem (yes, dogfooding) and built this with Claude Code. It started as an on-and-off weekend project in July 2026. When friends started finding it useful, I turned it into a proper website.',
  'This is my small way of giving back to the community. I hope it saves you a few laps around the block and a bit of bill shock at the gantry.',
];

export const FOUNDER_SIGNOFF = 'Happy Parking!';

/** Bram's personal X account. */
export const FOUNDER_X_URL = 'https://x.com/brahmasta';
export const FOUNDER_LINKEDIN_URL = 'https://www.linkedin.com/in/brahmasta/';

/** Bram's full name and a one-line introduction, for the About page profile. */
export const FOUNDER_NAME = 'Brahmasta Adipradana';
export const FOUNDER_INITIALS = 'BA';
export const FOUNDER_ROLE = 'Product manager in Singapore, and a father of two.';
export const FOUNDER_THREADS_URL = 'https://www.threads.com/@brahmasta';

/** The Threads post that introduced wheretopark.sg. */
export const LAUNCH_THREAD_URL = 'https://www.threads.com/@brahmasta/post/Dduspt7kpXK';

/** Press coverage, newest first. Headlines are kept in the language they ran in. */
export const PRESS: { outlet: string; date: string; headline: string; lang: string; url: string }[] = [
  {
    outlet: 'Berita Harian',
    date: '28 September 2026',
    headline: 'Susah cari tempat letak kenderaan ketika anak main bola cetus idea bina laman sendiri',
    lang: 'ms',
    url: 'https://www.beritaharian.sg/mata-mata/3060249/susah-cari-tempat-letak-kenderaan-ketika-anak-main-bola-cetus-idea-bina-laman-sendiri',
  },
];

/** Replies to the launch thread, quoted as written. `after` says what the comment led to. */
export const THREADS_COMMENTS: { handle: string; quote: string; url: string; after?: string }[] = [
  {
    handle: '_abcdecha',
    quote: 'what a lifesaver 😭 is your app motorcycle-inclusive? 🥹',
    url: 'https://www.threads.com/@_abcdecha/post/Ddv-MHfmKwZ',
    after: 'This question led to the motorcycle filter.',
  },
  {
    handle: 'mimiwafiy',
    quote: 'Oh my god. Life saver!!',
    url: 'https://www.threads.com/@mimiwafiy/post/Ddx5Bxnmm9T',
  },
  {
    handle: 'send2rashmi',
    quote: 'Congratulations Brahm! Amazing!!',
    url: 'https://www.threads.com/@send2rashmi/post/DdxLqlWk2ec',
  },
];
