# Roadmap

- [x] Phase 0: product requirements, source assessment, architecture and sample prototype.
- [ ] Phase 0 review: Gabe/Hala review aesthetics, categories, shortlist behavior and budget model. Validate on actual iPhones.
- [ ] Phase 1 (roughly 1–2 weeks): one permitted live feed plus manually curated local entries, normalized schema, provenance/freshness, deduplication, admin entry, rule-based ranking. Gate: sufficient useful coverage for both bases; no paid credentials required.
- [ ] Phase 2 (1–2 weeks): HTTPS deployment, proper iOS icons, offline/error polish, household authentication, database saves/votes, authorization tests and deletion. Gate: two devices share safely; verify infrastructure terms and costs before provisioning.
- [ ] Phase 3 (1–2 weeks): weather adapter, date windows, distance estimates and feedback ranking. Gate: recommendations improve across four weekends; label travel uncertainty.
- [ ] Phase 4 (1–2 weeks): optional Google Calendar OAuth, busy-time overlap, explicit add-event preview, revoke flow. Gate: least-privilege permissions and no accidental writes.
- [ ] Later: additional licensed feeds, festival collections, itinerary building and reminders. Paid services require Gabe's approval.

Estimates are planning ranges, depend on source access and feedback, and are not delivery commitments.

- [x] Two researched Top 5 lists for Dec 19–20; nested Food GF control; automatic weather and historical fallback; local saved-food CSV import.
- [ ] Import actual Google Maps restaurant entries after authorized access/export; automatic list sync unavailable.
- [ ] Scheduled source refresh and full iPhone testing.

- [x] Replace fictional cards with dated, source-linked discoveries and shared Top 5 inventory.
- [ ] Refresh editorial inventory before each weekend; widen music, comedy and nature coverage.

- [x] Inline details and map links; venue/location in Top 5; protected live-search implementation with fake-provider tests.
- [ ] Securely configure key/code, verify Blobs in production, and test one approved paid search within $5/month.
