# Weekend Radar

A curated, mobile-first family discovery prototype. All listings are fictional, dated December 19–20, 2026. No subscriptions, keys, accounts or dependencies required.

## Run
Install Node.js (tested with v24). In this folder run `npm start`, then open http://localhost:4173. Stop with Ctrl+C. Run `npm test` for smoke checks. Localhost is accessible on this computer only. iPhone installation needs an HTTPS deployment; that is not configured. No service has been purchased or deployed.

## Review
Switch Astoria/Glen Spey; filter category, day, price per person, approximate travel, indoor weather suitability and GF options. Save picks, open Our shortlist, and toggle Gabe/Hala votes. Preferences persist in this browser. Shortlist filters remain active. Votes are a local demonstration, not authenticated or synchronized. Weather is a manual scenario, not a forecast. GF labels are samples, not dietary guarantees. Clear site data to reset. The shell caches for offline use after an initial visit; real source ingestion is absent.

## Structure
`index.html`: accessible responsive interface; `app.js`: sample records, filtering and local persistence; `server.cjs`: local static server; `sw.js` and manifest: basic PWA shell. `PRODUCT.md`, `SOURCES.md`, `ROADMAP.md`, `DECISIONS.md`: evolving specifications. Production requires security review, proper icons, device testing, authentication and source licensing checks.
