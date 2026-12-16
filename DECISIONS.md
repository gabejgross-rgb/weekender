# Decision log

2026-12-14 — Start with dependency-free HTML/CSS/JavaScript. This makes the first prototype easy to run and inspect without build tools or supply-chain dependencies. Revisit components/framework when real integrations justify it.

2026-12-14 — Static PWA frontend + small server-side API + managed SQL database for live MVP. Suggested next stack: TypeScript/Vite frontend, Cloudflare Pages/Workers and D1, subject to current free-tier/terms verification before deployment. Static delivery is inexpensive; server-side adapters protect keys; SQL keeps households, votes and event provenance understandable. No paid plan authorized. Expected prototype operating cost $0; production pricing is not yet verified or promised.

2026-12-14 — Rule-based ranking first: hard constraints (dates/budget/travel) then explicit interest weights, freshness and household likes. Record explanations. Avoid paid LLM calls and opaque recommendations until feedback demonstrates value.

2026-12-14 — Source adapter boundary: each adapter emits id, sourceId, sourceURL, title, description, venue, lat/lon, start/end/timezone, cost range/currency/fees, categories, indoor status, GF evidence, fetchedAt, status and license metadata. Deduplicate by normalized title/venue/start with human review for conflicts. Keep last successful fetch and expiry; never present stale inventory as verified.

2026-12-14 — Household sharing needs authenticated accounts and server-enforced household access; local votes demonstrate UX only. Calendar OAuth tokens must be encrypted server-side, revocable and excluded from logs. Calendar integration deferred until shortlist value is established.

2026-12-14 — Open-Meteo noncommercial free endpoints for automatic weather; no keys. Explicit ten-year monthly reanalysis average when forecast missing. Do not substitute invented weather. Saved Maps list has no documented supported personal-list API; use direct list link plus local CSV import. Private imported places never bundled in public deployment.

2026-12-15 — Isolate weather behind a Netlify function and remove service-worker fetch interception while investigating browser interaction stalls. No paid plan added. Upstream requests time out after six seconds; client after eight.

2026-12-15 — One editorial dataset for cards and Top 5, with distinct IDs from demo events. Unknown prices stay unknown. Exclude mismatched booking links. No automated scraping introduced.

2026-12-15 — GPT web search uses a server-only key, private household code, source URL validation, six-hour shared cache and atomic monthly estimated-usage reservations. Paid search stays off until secure configuration. Card information is inline; Google Maps links use the documented api=1 search format.

2026-12-15 — Remember-device uses a signed HttpOnly cookie rather than storing household credentials in browser-readable storage. Thirty-day expiry and explicit Forget control.
