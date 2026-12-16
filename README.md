# Weekend Radar

A curated, mobile-first family discovery prototype. All listings are fictional, dated December 19–20, 2026. No subscriptions, keys, accounts or dependencies required.

## Run
Install Node.js (tested with v24). In this folder run `npm start`, then open http://localhost:4173. Stop with Ctrl+C. Run `npm test` for smoke checks. Localhost is accessible on this computer only. Live HTTPS site: https://weekend-radar-gross.netlify.app/ . Source: https://github.com/gabejgross-rgb/weekender . Netlify builds main with `node build.cjs` and publishes only dist. No paid plan added.

## Review
Switch Astoria/Glen Spey; filter category, day, price per person, approximate travel, indoor weather suitability and GF options. Save picks, open Our shortlist, and toggle Gabe/Hala votes. Preferences persist in this browser. Shortlist filters remain active. Votes are a local demonstration, not authenticated or synchronized. Weather is a manual scenario, not a forecast. GF labels are samples, not dietary guarantees. Clear site data to reset. The shell caches for offline use after an initial visit; real source ingestion is absent.

## Structure
`index.html`: accessible responsive interface; `app.js`: sample records, filtering and local persistence; `server.cjs`: local static server; `sw.js` and manifest: basic PWA shell. `PRODUCT.md`, `SOURCES.md`, `ROADMAP.md`, `DECISIONS.md`: evolving specifications. Production requires security review, proper icons, device testing, authentication and source licensing checks.

## December 14 update
Top 5 for each base is a manually researched December 19–20 snapshot, separate from fictional discovery cards. Other dates show no reviewed picks. Weather requests Open-Meteo forecasts for selected dates and falls back to computed 2016–2025 same-month averages from reanalysis; these are ten-year monthly statistics, not official 30-year normals or date-specific forecasts. Provider failures show unavailable; requests time out and responses cache in session for one hour. Food has the GF filter and a local Google Takeout CSV import (Title/Name, Note, URL); imports stay on that browser. Google list linked but unread due to denied browser permission; no automatic sync. Only import a restaurant list; category inference absent.

## Responsiveness repair
Weather now uses a same-origin Netlify function with bounded client/server timeouts. Controls initialize before weather starts. Removed duplicate rendering on change and replaced the old offline service worker with a recovery worker that does not intercept requests. Offline mode is temporarily suspended.

## Real discoveries
Fictional inventory replaced with 11 researched listings for Dec 19–20, reviewed Dec 15. `events.js` is the editorial source of truth for cards and Top 5. Unknown prices are excluded when a budget is selected. Travel is an editorial estimate, not routing data. Dates filter actual occurrences. Demo saves are removed without reassigning them to real events. GF flags remain unverified. Food imports remain local; no Google list entries extracted. No scheduled event refresh yet.

## Live search and card update
Top 5 now includes venue and home base. Full event information, booking/source and Google Maps directions links live on cards; the detail dialog is removed. Saved-food link has a Copy link fallback; its target list access is unverified. Live web search UI and server endpoint are built but require secure activation; see SEARCH_SETUP.md. $5/month target approved, no real API call made.

## Remember this device
Household access can persist for 30 days with a signed Secure, HttpOnly, SameSite cookie. The code is not saved in localStorage. Uncheck Remember for a browser-session cookie; Forget clears it on that device. Changing RADAR_SEARCH_CODE revokes existing sessions.
