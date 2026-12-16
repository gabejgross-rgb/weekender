# Event-source assessment · checked 2026-12-14

| Source | Accessibility / cost evidence | Limits and approach |
|---|---|---|
| Ticketmaster Discovery | Public developer key; published default 5,000 calls/day and 5/second. No paid subscription proposed. | Good music/theater coverage; weak small local experiences. Review General API terms, attribution, retention and permitted caching before enabling. A quota is not a guarantee of free unlimited use. |
| NYC Parks Open Data | Official Upcoming 14 Days dataset and legacy event listing expose structured data/API metadata. No paid subscription identified. | Strong free outdoor NYC coverage; not Glen Spey. Confirm dataset freshness, license, request limits and schema with an actual ingestion spike. |
| Eventbrite | Developer portal offers free keys, but public citywide event search was retired. | Do not assume a free key grants discovery access. Organizer-authorized endpoints or distribution partnership needed; partnership pricing/access unknown. Defer broad aggregation. |
| Local organizers / tourism boards | Candidate sources: Sullivan Catskills, Delaware Highlands Conservancy, Bethel Woods, local libraries and arts venues. Accessibility and prices not verified. | High relevance to Glen Spey. Start with manual summaries and original links; request RSS/ICS or reuse permission. Public webpages do not imply scraping rights. No automated collection until reviewed. |

## Verified primary references
- Ticketmaster API: https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/
- Ticketmaster general terms: https://developer.ticketmaster.com/support/terms-of-use/
- NYC Parks upcoming dataset: https://data.cityofnewyork.us/Recreation/NYC-Parks-Public-Events-Upcoming-14-Days/w3wp-dpdi
- NYC Parks legacy dataset: https://data.cityofnewyork.us/d/fudw-fgrp
- Eventbrite developer documentation: https://www.eventbrite.com/platform/new/api
- Eventbrite retirement notice: https://groups.google.com/g/eventbrite-api/c/FT2MsDswdrA

Research verified published documentation, not successful authenticated API calls. Contract-specific storage, image reuse and commercial permissions remain gating checks. Do not apply Ticketmaster Partner API terms to Discovery by assumption. Begin with one structured NYC source and permission-based local curation rather than promise comprehensive aggregation.

## Adjacent integrations to investigate
Weather: evaluate US National Weather Service official API and its usage requirements before implementation; no subscription proposed. Calendar: verify Google Calendar OAuth scopes, verification requirements and quotas before implementation. Dining: manually attach documented GF notes and confirmation dates; no restaurant scraping or safety inference. Routing: use approximate distances initially, not pretend drive-time accuracy.

## New sources
Astoria Live weekly roundup https://astoria-live.kit.com/posts/this-week-in-astoria-december-14th-20th and Sullivan Catskills December calendar https://sullivancatskills.com/sullivan-catskills-event-calendar/month/2026-12/ supply concise curated titles/dates with links, not bulk scraped feeds. Admission and opening hours may remain unknown. Weather https://open-meteo.com/en/docs and https://open-meteo.com/en/docs/historical-weather-api — noncommercial free use, attribution displayed; no SLA. Google Maps list linked by user; browser access denied, no entries extracted.

## Real discovery inventory · reviewed 2026-12-15
Astoria Live Dec 14–20 newsletter supplies four dated local listings; MoMI individual screening pages supply Dec 19 and 20 screenings and adult admission plus online fees. Sullivan Catskills dated Dec 19 calendar and individual event pages supply five regional listings. Concise editorial summaries with source links; no booking availability check or feed automation. Midwinter Respite excluded because its outgoing booking link resolved to a different event. Weather remains independently under investigation.

## Real discovery inventory · reviewed 2026-12-15
Astoria Live Dec 14–20 newsletter supplies four dated local listings; MoMI individual screening pages supply Dec 19 and 20 screenings and adult admission plus online fees. Sullivan Catskills dated Dec 19 calendar and individual event pages supply five regional listings. Concise editorial summaries with source links; no booking availability check or feed automation. Midwinter Respite excluded because its outgoing booking link resolved to a different event. Weather remains independently under investigation.
