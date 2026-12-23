# Carpark data sources — mall & office coverage

_Written 2026-09-26 in response to user feedback on Threads
(<https://www.threads.com/share/Fj1h4FdOE/>): CBD building carparks (Singapore Land
Tower, Battery Road) missing, and Tampines Mall search showing only HDB carparks._

## What the feedback turned out to be

Audited against the production DB (`carparks` + `rate_rows`) on 2026-09-26.

| Complaint | Cause | Fix |
|---|---|---|
| Tampines Mall search shows only HDB carparks | **Ranking, not data.** Tampines Mall (15m, JustPark live lots), Century Square (110m) and Tampines 1 (183m) are all in the DB with 2026-05 rates. Cost sort puts ~20 HDB carparks at $0.60/30min above the malls' ~$1.35/h, so they land at the bottom of the list. | Results now pin the destination's own carpark first ("At destination") — `src/lib/destinationMatch.ts`. |
| CBD towers missing (Singapore Land Tower, Battery Road…) | **No coordinates.** 254 `LTA_DATAGOV` carparks — the 2018 LTA "Carpark Rates" CSV — have `lat/lng = NULL`, so `fetchNearbyCarparks` drops them from every search. Includes Singapore Land Tower, Six Battery Road, One Raffles Quay, Republic Plaza, UOB Plaza, OCBC Centre, OUB Centre, Asia Square, Capital Tower, MBFC, Tampines Junction, IKEA Tampines. Their rates are also Nov-2018. | Curate the CBD towers into `scripts/data/curated-malls.json` (reusing the `LTA:` id → becomes `MANUAL` with coords + fresh rates), and map the CapitaLand towers' JustPark live lots. |

Coverage today, by source:

| agency / source | carparks | no coords | no capacity |
|---|---:|---:|---:|
| HDB / HDB | 2,265 | 0 | 2,265¹ |
| URA / URA | 661 | 1 | 3 |
| LTA / LTA_DATAMALL | 40 | 0 | 17 |
| LTA / MANUAL (curated) | 23 | 0 | 12 |
| **LTA / LTA_DATAGOV (2018 CSV)** | **254** | **254** | 254 |
| JTC / JTC | 28 | 0 | 28 |
| OPERATOR / MANUAL | 3 | 0 | 3 |

¹ HDB capacity comes from the live feed at runtime, not the DB column.

**Why not just geocode the 254 rows in place:** `migrateLtaCsv` in
`scripts/migrate-to-supabase.ts` wipes and recreates every `LTA_DATAGOV` row on
each full sync, so coordinates written onto those rows are lost on the next run.
Curated entries are `source='MANUAL'` and survive the sync
(see the `loadManualCarparkIds` guards). The long tail also contains closed or
renamed places (Liang Court, Underwater World, Jurong Bird Park, Golden Mile
Complex, the old Hilton on Orchard) and duplicates of carparks we already carry
(Tangs, The Centrepoint, Lot 1, Clarke Quay…), so it needs review, not a blind
geocode. That review is now done — see [Long tail](#long-tail-added-2026-09-27).

## Sources — prices

| Source | Covers | Freshness | Access | Use |
|---|---|---|---|---|
| **Operator / landlord websites** (CapitaLand, Frasers mall "Visit" pages, Singapore Land Group, Keppel REIT, CDL) | Their own buildings | Current | Public HTML | Primary source for curated rate cards |
| **CapitaLand JustPark rate cards** (same page as the live lots; `X-APIAction: SelectSiteNoAuth/OnGetHourlyRateInfo`, `JData` = the site code in quotes) | Every CapitaLand site in the feed | Current; also announces upcoming changes ("Effective from 2027") | Same antiforgery handshake as live lots | **Use first for CapitaLand.** Read for all sites 2026-12-23; aggregator cards had drifted on 8 |
| **motorist.sg** per-building pages (`/parking/<slug>-parking-rates`) | Most malls & CBD towers | Mostly 2025–26 | Public HTML | Existing curated-malls provenance; good cross-check |
| **ParkingGoWhere** (`parking-go-where.com/carpark/<slug>`) | 4,000+ carparks | Per-carpark "verified on" dates, many 2026 | Public HTML, no API | Cross-check only — don't scrape |
| **GetGo CBD parking guide** (<https://www.getgo.sg/blog/guide-to-parking-and-parking-rates-in-cbd>) | CBD towers | "Correct as of 14 Jan 2026" | Blog | Cross-check for CBD |
| **officespaces.com.sg Raffles Place guide** (<https://officespaces.com.sg/where-to-park-in-raffles-place/>) | 20+ Raffles Place carparks | Undated | Blog | Discovery list for CBD curation |
| **LTA OneMotoring "Parking Rates"** (`onemotoring.lta.gov.sg/.../parking_rates.1.html` … `.8.html`) | "Selected commercial buildings" | Unverified — likely upstream of the 2018 CSV | Public HTML | Diff a few rows vs the CSV before investing |
| data.gov.sg **Carpark Rates** `d_9f6056bdb6b1dfba57f063593e4f34ae` | 357 malls/hotels/offices | **Nov 2018**, no coordinates | Open API | Cold-start only; already ingested as `LTA_DATAGOV` |
| JTC carpark details PDF (<https://www.jtc.gov.sg/-/media/project/jtc-cx/corpweb/assets/get-help/season-parking/jtc_carpark-details_jan-2025.pdf>) | JTC public carparks, hourly + season | Named Jan 2025, produced Nov 2025 | PDF (`pdftotext -layout` reads it cleanly; OCR does not) | ✅ Rates for all 28 JTC carparks (2026-12-23) |
| URA Data Service | ~2,000 URA carparks | Daily | API key | Already ingested (daily cron) |
| HDB rules (`scripts/lib/hdb-rates.ts`) | All HDB | Rule-based | — | Already ingested |

## Sources — live lot numbers

| Source | Covers | Access | Status |
|---|---|---|---|
| data.gov.sg carpark-availability | All HDB | Open API | ✅ integrated |
| LTA DataMall CarParkAvailabilityv2 | HDB + URA + ~39 LTA carparks (Orchard, Marina, HarbourFront, JLD) | API key | ✅ integrated. API guide v6.9 (Aug 2026) adds no private carparks |
| **CapitaLand JustPark** | 91 sites: 13 retail, **8 CBD commercial towers**, 70 business parks | Scrape (antiforgery handshake) | ✅ **All 69 sites that publish a count are mapped** (2026-09-29). 32 map onto curated rows with rate cards; 37 (CapitaSky, Asia Square Tower 2, 21 Collyer Quay + business parks) get coordinates-only rows from `scripts/data/justpark-sites.json` via `npm run migrate:justpark`: live lots, no price until curated. The other 22 (Westgate Office, Cintech II–IV, Galaxis sub-sites, KA Place, The Gemini, all 13 VPC logistics sites) report `LotBalance: "NA"` upstream, so there is nothing to show |
| Lendlease Plus app | Parkway Parade, 313@Somerset, Jem, Paya Lebar Quarter | App-only (would need HAR capture; likely against app ToS) | Later — new live coverage would be Parkway Parade + PLQ |
| Wilson Parking / Wilson One app | Many CBD office carparks | App-only | Later (already P3 on the roadmap) |
| Frasers Property (Tampines 1, Century Square, Causeway Point, Northpoint…) | — | **No public live feed found** (FRx app does rewards/wayfinding) | Static rates only |
| Mapletree, Singapore Land Group, Keppel REIT, CDL | — | No public live feed found | Static rates only |
| Aggregators (Parkaholic, wherecrowded.sg, RoadKaki, ParkingGoWhere) | Their "live" counts are the same government feeds + JustPark | — | Nothing new — avoid |
| Parkopedia | Long tail (upstream for Apple / HERE Maps) | Paid licence | Fallback if curation doesn't scale |
| Crowdsourced check-ins (shipped) | Any carpark | In-app | The only realistic live signal for Frasers/Keppel/SLG buildings |

## CBD pack (added 2026-09-26)

Eight buildings curated into `scripts/data/curated-malls.json`, plus the
user-submitted 18 Cross Carpark (below). Coordinates are
OneMap building points (via the Open-Data-Licensed OneMap postal-code dump,
<https://github.com/xkjyeah/singapore-postal-codes>, cross-checked against the
DB's existing Tampines rows to within metres). Each entry's `provenance.note`
records the sources and any conflicts.

| Building | Id | Weekday day rate | Live lots | Confidence |
|---|---|---|---|---|
| Six Battery Road | `LTA:six_battery_road` | $3.20/30min | ✅ JustPark SBR | High (verified 2026-05-27) |
| One Raffles Place | `LTA:oub_centre` | $3.27/30min | — | Medium (weekend card conflicts with an older promo) |
| Republic Plaza | `LTA:republic_plaza` | $3.00/30min | — | Medium-low (evening/weekend from an undated page) |
| Ocean Financial Centre | `OPERATOR:ocean_financial_centre` | $1.20/10min | — | Medium (two agreeing undated sources) |
| Marina Bay Financial Centre + MBLM | `LTA:marina_bay_financial_centre_…` | $1.18/10min | — | Medium (GetGo Jan 2026; Saturday assumed = weekday) |
| Asia Square Tower 1 | `LTA:asia_square` | $1.10/10min | — | Medium-low |
| Capital Tower | `LTA:capital_tower` | $2.80/30min | ✅ JustPark CT | Medium-low (sources undated) |
| OUE Bayfront | `LTA:oue_bayfront_…` | $1.07/10min | — | Medium |
| 18 Cross Carpark (China Square Central / Cross Street Exchange; also the Great Eastern Centre carpark) | `MANUAL:18_cross_carpark` — user-submitted, admin-managed, **not** in curated-malls.json | $1.90/30min | — | High (user submission 2026-09-26; matches the Apr 2026 guide's "Cross Street Exchange $1.90/half hour") |

**Admin rate-drop bug (fixed 2026-09-27):** approving a community "new carpark"
or rate edit silently dropped every rate when any row was per-entry —
`parseRates` sent `per_block_cents/block_minutes = null` into NOT NULL columns,
failing the whole insert. 18 Cross Carpark and Stamford Place were approved
on 2026-09-26 with zero rates because of it. Fixed in `api/_admin/carparkWrite.ts`
(per-entry rows store 0/0; a `08:00`–`08:00` band is stored as all-day).

**Not added — need a check (signage, operator, or ParkingGoWhere) first:**

- **Singapore Land Tower** — LTA's 2018 record says *"For Tenants only"*; no
  public hourly rate card found anywhere. Confirm whether visitors can park at all.
- **One Raffles Quay, UOB Plaza, OCBC Centre** — only pre-2023 figures (before the
  GST rise), conflicting between sources.
- **CapitaGreen, CapitaSpring, CapitaSky, Asia Square Tower 2** — public hourly
  carparks with JustPark live lots, but no rate card found. Once one is confirmed,
  add the entry + its JustPark code and they get live counts immediately.
- **Clifford Centre** (open status unclear — possible redevelopment), **Far East
  Square, SGX Centre** (2018 rates only), **Guoco Tower** (one band only),
  **IOI Central Boulevard, Fullerton, Income at Raffles, Robinson 77** (no data).
- **8 Shenton Way** — AXA Tower site, demolished; never surface it.

## Long tail (added 2026-09-27)

`scripts/data/lta-datagov-coords.json` holds reviewed OneMap building points for
`LTA_DATAGOV` carparks. `migrateLtaCsv` reads it whenever it recreates a
standalone, so the coordinates survive every full sync. The rows keep
`source='LTA_DATAGOV'`, so the app's "2018 rate" badge still warns, and the SSR
`/carpark/<slug>` page now says the same.

**Where it stands (2026-09-29):** the first review (below) placed 145 of 246 rows.
The 2026-09 rate audit (`curated-malls.json`, 742 commercial carparks) then curated
135 of those same ids with fresh rates and its own coordinates, which sit a median
20 m from these (90th percentile 74 m; the outliers over 100 m are campuses such as
Chinese Garden, Downtown East, NUH, SGH and the Zoo). Production is down to 54
`LTA_DATAGOV` rows, and the file now places the 3 the audit didn't cover: Jurong
Theatre, Shenton House, West Coast Plaza. Re-run the geocoder after each audit.

**Regenerate:** `npm run geocode:lta-datagov` (dry run, prints the report; also saved
to `scripts/out/lta-datagov-geocode.md`), then `-- --write` to update the JSON. It
reads the DB with the anon key, matches names against the OneMap postal-code dump
(2017, cached in `scripts/out/`) and then the OneMap search API. The rules and the
hand-review table (`REVIEWED`: skip / accept / alias) are in
`scripts/lib/lta-datagov-geo.ts`, tested by `scripts/lib/lta-datagov-geo.test.ts`.

What it did with each row in the first review (2026-09-27, all 246 rows). The same
rules decide the 54 left today — 3 placed, 46 skipped, 5 unmatched:

| Outcome | Rows | Rule |
|---|---:|---|
| Placed | 145 | The OneMap building name matches the carpark name (or its address, for rows named "25 Toa Payoh Lorong 8", or a reviewed alias such as Tampines Junction → "Income at Tampines Junction") |
| No usable price | 30 | Every cell unparseable, or only "Free" / per-entry strings that `rateRowToDb` drops. A pin would show the invented `ratesFor('LTA')` $1.60/30min placeholder (tagged `MANUAL`, so no 2018 badge). Includes IKEA Tampines, Singapore Land Tower, JCube, Mustafa. `migrateLtaCsv` rechecks this on every sync (`standalonePlacement`) |
| Duplicate / same carpark | 34 | A same-named carpark within 150 m (Clarke Quay, Lot 1, orchardgateway, Millenia Walk, Bukit Panjang Plaza…), a "Car Park at X" note in the CSV (Pan Pacific, Mandarin Oriental and Marina Mandarin → Marina Square; Swissotel → Raffles City), identical rates (Conrad / Ritz-Carlton → Millenia), a reviewed shared carpark (Mandarin Gallery → Hilton Singapore Orchard, Marriott → Tang Plaza, HDB Hub → `HDB:HDBH`), or the CSV listing a building twice |
| Closed or renamed away | 15 | Liang Court, Novotel Clarke Quay, Clifford Centre, Tanglin Shopping Centre, Comcentre, Golden Shoe, Keypoint (now City Gate), Underwater World, Golden Mile Complex, Pearl's Centre, 8 Shenton Way, the old Hilton, Iluma (now Bugis+), Mandarin Orchard and Meritus Mandarin (now Hilton Singapore Orchard). Jurong Bird Park falls out earlier, under no usable price |
| `MANUAL`-protected | 3 | Both Changi Airport rows and Marina Bay Sands carry hand-fixed rates (migration 002). The sync never recreates them, so JSON can't reach them — curate them in `curated-malls.json` to map them |
| Unmatched | 19 | No confident building match: Berjaya Hotel, Central Place, Copthorne Orchid, CPF Building, Gallery Hotel, Hougang Plaza, IKEA Alexandra (OneMap's only "IKEA" is in Tampines), Katong Village, Paramount Hotel, The Verge… Off the map; add a `REVIEWED` alias to place one |

Closures were checked against news and operator sources on 2026-09-27. **Recheck
before relying on these:** Shenton House (sold 2023, redevelopment due end-2026),
Singapore Shopping Centre, Anchorpoint and Delfi Orchard (all up for sale). Several
placed buildings kept their 2018 name after a rebrand (Grand Park Orchard → Pullman,
Peninsula Excelsior → Wyndham, Robinson Centre → 61 Robinson, PoMo → GR.iD,
Traders → Hotel Jen Tanglin); the location is right, the name is not current.

Found along the way:

- A full sync used to **overwrite curated carparks** whose id a CSV name reuses
  under another name (curated "AMK Hub" is `LTA:ang_mo_kio_hub`; the CSV's "Ang Mo
  Kio Hub" didn't name-match, so it upserted over the curated row, nulling its
  coordinates and replacing its rates). With the rate audit's 241 `LTA:`-id entries
  in production, a full sync from before this fix overwrites **67 of the 839**
  curated carparks (Tampines Junction, AMK Hub, NUH, SGH, Orchard hotels…) — measured
  by running the sync against an in-memory copy of production. `migrateLtaCsv` now
  skips any standalone whose id has `MANUAL` rate_rows; the same run leaves all 839 alone.
- The rate audit removed Bedok Point and 798 Upper Bukit Timah Road from the DB. A
  full sync recreates every CSV row, so they come back without coordinates; the
  `REVIEWED` table keeps a later geocode run from pinning them.
- **Bugis Junction is on no map.** `findMatches` pairs the CSV's "Bugis Junction"
  with "Bugis+" (prefix "bugis"), and as Bugis+ is curated the row is dropped.
  Needs its own curated entry.

## Recommended order

1. ✅ Pin the destination's own carpark (Tampines fix).
2. ✅ CBD pack: eight towers curated + 18 Cross Carpark's submitted rates restored, JustPark live lots for Six Battery Road +
   Capital Tower + Clarke Quay. Needs `npm run migrate:malls` to reach production.
3. Verify the "not added" CBD list above (starting with Singapore Land Tower and
   the four CapitaLand towers, which get live lots the moment they have a rate card),
   plus Sengkang Grand Mall.
4. ✅ Long tail: reviewed and mostly curated by the rate audit; the 3 it didn't
   cover are placed from `scripts/data/lta-datagov-coords.json` (see
   [Long tail](#long-tail-added-2026-09-27)). Needs a full
   `npx tsx scripts/migrate-to-supabase.ts` to reach production — only with the
   curated-carpark guard in place. Next: Changi / MBS coordinates and Bugis Junction.
5. Refresh curated rate cards every ~6 months (each entry carries
   `provenance.verified`; the guard test in `scripts/lib/curated-malls.test.ts`
   requires it).

## Keeping HDB and JTC current

HDB and JTC carparks are synced by hand from data.gov.sg. The daily
`/api/cron/data-health` check compares each dataset's own "last updated" date
with our last sync (`src/lib/server/upstreamDatasets.ts`): a source that
changed upstream is a review note for a week, then an alert (the cron fails,
which is the notification). Unchanged sources never alert, however old.

When HDB is flagged:

```bash
npm run sync:hdb:dry   # what would change; writes nothing
npm run sync:hdb       # sync HDB carparks and rates only
```

The dry run lists new carparks, carparks whose address, type, payment system
or rate-affecting fields changed, and carparks that are gone from the source.
A sync never deletes those: check each and remove it by hand if it has closed.
Every run that writes is recorded in `ingest_runs`.
