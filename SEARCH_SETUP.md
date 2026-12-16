# Live search setup

The website has a search UI and Netlify function, but paid requests stay disabled until the owner configures the server. Never put the OpenAI key in source, chat, a browser field on Weekend Radar, or the published dist directory.

In Netlify → weekend-radar-gross → Environment variables, create secret values scoped to Functions:

- `OPENAI_API_KEY`: an OpenAI project key with Responses permission.
- `RADAR_SEARCH_CODE`: a long random household access code, separate from the API key. Enter only this code in Weekend Radar when searching. It is not stored by the app.
- `LIVE_SEARCH_ENABLED`: `true` only after reviewing costs, metering and account billing.

Deploy after setting variables. Keep OpenAI auto recharge off and use a dedicated project. Approved target: $5/month. The app maintains a shared UTC calendar-month estimated usage ledger in Netlify Blobs with atomic conditional writes. Each cache miss reserves $2.50; reported usage releases the difference using conservative long-context rates ($2/M input, $7.50/M output plus $0.01 search). Missing usage or failed provider requests retain the reservation. Remaining allowance under $2.50 blocks new paid searches; cached searches remain available. This intentionally may stop before $5. It is an application estimate, not an invoice-level guarantee; rates and provider/hosting costs must be reviewed before enablement. No automatic retries. Check actual OpenAI billing during the initial pilot.

Uses GPT-6.1 Terra, Responses API, one web-search tool call maximum, 2,500 output tokens, 25-second provider timeout. Returns at most five suggestions whose source URLs appear in web-search citations/sources. Six-hour shared cache key includes home base, date range, category, budget and travel tolerance. Sources are prominently linked; results are suggestions requiring organizer confirmation. Missing travel times exclude live results under tighter travel filters. GF is never inferred.

Netlify Blobs SDK pinned at 11.1.7. Existing Netlify service remains in use; no paid tier requested. End-to-end paid-provider testing requires the owner's API key and activation; automated tests use a fake provider and in-memory store only.

References: https://developers.openai.com/api/docs/guides/tools-web-search and https://developers.openai.com/api/docs/models/gpt-6.1-terra and https://docs.netlify.com/build/data-and-storage/netlify-blobs/
