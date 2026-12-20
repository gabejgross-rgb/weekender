# Weekend Radar

Weekend Radar shows one region at a time. Use `Astoria` for New York City, `Glen Spey` for the Upper Delaware area and `DC/NoVA` for Washington, DC and Northern Virginia. For DC/NoVA, weather and estimated travel times use Herndon, VA as the base. Include the city and state or district in venue and itinerary addresses for accurate directions. From chats shows only records with pushedAt. All ideas includes older editorial listings. Votes, restaurant imports and up to five explicit picks per location persist in the current browser. No paid search, login or API credentials. Weather is optional via the keyless Netlify weather function. Remove obsolete search secrets in Netlify settings after rollout.

Run npm start (localhost port 4173), npm test and node build.cjs. Netlify publishes dist from main to https://weekend-radar-gross.netlify.app/. Historical design notes in the other documents predate this version.

## Publishing from chat

Only publish explicitly selected public details. Edit events.json on current main after confirming this version is deployed. Use a unique stable numeric id, location, title, category, place, dates (ISO local dates or [] for evergreen), time, price (number or null), travel (minutes or null), indoor (boolean or null), gf, reason, source (public HTTPS), sourceName and checked (YYYY-MM-DD). Set pushedAt to the actual ISO timestamp with offset for each requested push. Never set Top 5 in a push.

Keep the whole public plan. Preserve details, notes and priceNote as plain text with line breaks, mapPlace for directions and links as an array of {label,url}. For a tour preserve itinerary as an ordered array of {time,title,place,note,url,mapPlace}. Compare each stop, address, timing, reservation, transition, option and caveat with the chat before committing. See record 107. Avoid duplicates, preserve unrelated data and verify the deployed JSON and rendered detail view.

## Voter names

In **Top 5 → Voter names**, enter a third name and choose **Save names** to add a third vote button. Clear the third field to hide it. Each slot keeps its votes when renamed or hidden. Names and votes stay local, so set them separately in each browser and Home Screen app.

A private setup link with a fragment such as `#voters=Alex,Sam,Jo` prefills the form and clears the fragment. Only Save names applies the change. Older two-name links preserve the third voter. Share site, event, Top 5 and calendar links omit these labels.

## Add to calendar

Choose **Add to calendar** on a card, in event details or on a shared event or Top 5 page. For multiple showtimes, expand the one you want. Google Calendar, Outlook.com and Microsoft 365 open an editable draft in a new tab. Review the time, change the description or location and add guests there. Apple Calendar and other apps can import the .ics download for a dated event. Editing and invitation support after import depend on the calendar app.

Times come from structured occurrences. A missing end gets a clearly marked one-hour placeholder in web drafts and no end in the file. Date-only ideas start as all-day drafts. Undated ideas leave scheduling to the web editor. The app skips unavailable sessions and never parses listing prose as a time.

Only public event information goes into a draft. Weekend Radar never reads a calendar, saves events or sends invitations. Saved copies do not update when a listing changes.

## Nearby food

For each push, include point as [latitude, longitude] for the venue and every itinerary stop when verified. Never substitute a home base or city center. Refresh dining.json from the linked Want to go list when covering new areas. Include only dining businesses within one mile of a NYC venue or five miles of a Glen Spey or DC/NoVA venue. Review mixed-list entries and keep only business name, address and point. Never publish personal notes, opaque IDs, account data or the complete list. Update the snapshot date in app.js after a refresh. Distances are approximate great-circle miles. A missing point or empty radius produces no suggestions. Manual CSV imports remain separate.

## Archive and expiration

Went stores a snapshot in browser local storage under radar-went-v1. Clearing that storage deletes the archive. Never reuse IDs, even after cleanup. Generate new numeric IDs with Date.now() plus a distinct offset per item. The site drops dated listings two calendar days after the last occurrence in New York. Undated ideas remain. The daily GitHub workflow removes expired entries from events.json at 05:17 UTC. Git retains prior revisions.

## Sharing

Share site sends the root URL. Share on a card sends /.netlify/functions/shared?key=event-ID. Share my Top 5 captures all selected IDs for the current base in /.netlify/functions/shared?key=top-ID-ID order. Links point to public details and never include votes, attendance or browser data. Anyone with a URL can view it. IDs are public and must never be reused, including IDs in retained.json or Git history.

The cleanup job moves expired public listings to retained.json for the rest of the 30-day sharing window. Netlify's shared function checks the date on every request and returns a temporary redirect to / when no valid items remain. Undated listings have no expiration. The shared pages have Open Graph previews and require no JavaScript.
