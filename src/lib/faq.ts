/**
 * WhereToPark FAQ. Shared by the homepage preview and /faq (and its FAQPage
 * JSON-LD). Every answer comes from the App Store and Google Play listings,
 * the wheretopark.sg site, or its privacy policy. Do not add claims that are
 * not in those sources.
 */
export type FaqItem = { q: string; a: string; group: "Basics" | "Prices and lots" | "Using the app" | "Privacy" };

export const FAQ_ITEMS: FaqItem[] = [
  {
    group: "Basics",
    q: "Is wheretopark.sg free?",
    a: "Yes. The app is free on iPhone and Android, and you can also use it in your browser at wheretopark.sg.",
  },
  {
    group: "Basics",
    q: "Do I need an account?",
    a: "No. You can search, compare and get directions without one. Signing in is optional and only syncs your saved carparks and places between your phone and the web. Sign in with Apple or Google on iPhone, and with Google on Android.",
  },
  {
    group: "Basics",
    q: "Is wheretopark.sg run by LTA, URA or HDB?",
    a: "No. wheretopark.sg is independent and not affiliated with any government agency or carpark operator.",
  },
  {
    group: "Prices and lots",
    q: "Where do the prices and free lots come from?",
    a: "From public sources including LTA DataMall, URA, HDB (data.gov.sg) and OneMap, plus operator rates and reports from drivers.",
  },
  {
    group: "Prices and lots",
    q: "How is the price for my stay worked out?",
    a: "The app estimates what you'll pay using the time you arrive and how long you're staying, including weekend and evening rates. Rates can change, so check the signs at the carpark.",
  },
  {
    group: "Prices and lots",
    q: "Which carparks show live free lots?",
    a: "Live lot counts show wherever the carpark publishes them. HDB and many LTA and operator carparks report them, updated about every minute.",
  },
  {
    group: "Prices and lots",
    q: "A rate is wrong or a carpark is missing. What do I do?",
    a: "Report it in the app, or email contact@wheretopark.sg.",
  },
  {
    group: "Using the app",
    q: "Can I find EV chargers, motorcycle lots or space for heavy vehicles?",
    a: "Yes. Filter the results for available lots, EV charging, motorcycles or heavy vehicles. Each carpark also shows its height limit and full rate schedule.",
  },
  {
    group: "Using the app",
    q: "Which map apps does it open?",
    a: "On iPhone, one tap opens directions in Apple Maps, Google Maps or Waze. On Android, Google Maps or Waze. You'll also see the walking time and route from the carpark to where you're going.",
  },
  {
    group: "Using the app",
    q: "Does it work with CarPlay?",
    a: "Yes. On iPhone you can find parking near you or near a saved place from the car screen, with prices, free lots and directions.",
  },
  {
    group: "Using the app",
    q: "Can I use it from an AI assistant?",
    a: "Yes. wheretopark.sg has a free MCP server at https://wheretopark.sg/mcp. Add that address to an assistant that supports MCP, such as Claude, and ask it where to park. There's no account or key. See wheretopark.sg/assistants for how.",
  },
  {
    group: "Using the app",
    q: "What is the 3D map?",
    a: "A beta that shows the same prices and free lots on a toy map of Singapore. Tap Try the 3D map on the home screen of the app or the website.",
  },
  {
    group: "Privacy",
    q: "What happens to my location?",
    a: "Your location is only used to find carparks near you and is not stored.",
  },
  {
    group: "Privacy",
    q: "Are there ads?",
    a: "No. There are no ads, your data isn't sold, and you aren't tracked across other apps and sites.",
  },
  {
    group: "Privacy",
    q: "Can I delete my account?",
    a: "Yes, at any time from inside the app.",
  },
];
