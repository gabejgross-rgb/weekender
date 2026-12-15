# Product requirements · v0.1 · 2026-12-14

## Outcome
Help Gabe and Hala choose a worthwhile weekend in minutes, discovering less obvious experiences around Astoria and Glen Spey. Success: at least three credible candidates and one mutually liked outing per weekend; measure after four real weekends, not from sample data.

## Audience and needs
Two adults planning together, sometimes with family. Interests: music across genres, food, arts, theater, comedy, culture, hikes, festivals, intellectual experiences and unusual attractions. GF suitability must distinguish confirmed options from unverified claims. Prices are per person, with fees and minimums marked unknown when absent. Budget should eventually support total party cost.

## Requirements
P0: location choice; upcoming dates; interests; budget; travel tolerance; indoor/outdoor suitability; editorial cards explaining why recommended; details with source, checked time and ticket link; saved shortlist; explicit empty/error/loading states; keyboard and mobile access. Sample prototype implements filters, cards, details and local saves/votes only. Dates are fixed samples and forecasts are absent.

P1: authorized live feeds, deduplication, time-zone-safe dates (America/New_York), freshness and cancellation checks, shared authenticated household shortlist, individual votes, simple preference feedback, weather forecasts with timestamps, accurate location-based distance and honest travel estimates. No secret keys in browser.

P2: opt-in Google Calendar availability using minimal read permissions, explicit preview before writing calendar events; learned ranking with explanation; itinerary suggestions; notifications only by consent.

## Trust and boundaries
Never invent live events or GF safety. Show original source and last verification. Link to organizers for final availability. Store only required household preferences; support deletion and disconnect. Do not ingest private calendars before consent. No unattended purchases. No scraping without checking terms and permissions. Expired listings must leave discovery; uncertain prices and travel remain visibly uncertain.

## Acceptance for live MVP
Both bases yield relevant verified listings; duplicate sources merge with provenance; expired/cancelled records excluded; filters work on 375px screens and keyboard; two accounts see synchronized votes; source outages show cached freshness; date boundaries and DST tested; no calendar writes without explicit action. Prototype acceptance is narrower: both bases, all filters, persistent saves, local votes and clear fictional labels work.

## Experience
Warm ivory, forest green, terracotta; editorial typography and generous cards; short explanations and small curated collections. Avoid endless result tables. Illustrative gradients are intentional and require no third-party image requests. Users retain control of filters; no opaque AI scoring needed initially.
