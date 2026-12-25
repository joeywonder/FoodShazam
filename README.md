# Aduanipa

Take a photo of a dish, find out what it is and see places nearby that are likely to serve it.

**Status: Phase 2.** Real dish recognition and real places work once their keys are set. Without
a key, that half of the app uses demo data and says so.

## Run it

Needs Node 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no keys you get demo mode, with a box on the home screen to
choose an outcome.

Phones only share their location over HTTPS or on `localhost`, so test that on a deployed copy.

## Use real data

Copy `.env.example` to `.env.local`, or set these in Vercel. Never commit them.

| Variable | Where to get it | Restrict it to |
|---|---|---|
| `ANTHROPIC_API_KEY` | https://platform.claude.com | |
| `GOOGLE_PLACES_API_KEY` | Google Cloud, with Places API (New) and billing on | Places API (New) |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | Google Cloud, with Maps JavaScript API on | Maps JavaScript API, and your domain |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Google Cloud, Map management. Optional while developing | |

Use two separate Google keys. The map key is visible in the browser, so its limits are what
protect it. Set a daily quota on both APIs: the app's own rate limit isn't a spending cap.

What each step asks for:

- A scan is one Claude request.
- A places search is one Google text search. It's two when the photo names a restaurant, and a
  typed city adds an ID-only search and a small lookup.
- Opening a place is one Google place lookup.

## Google's rules

- Place data is never stored or cached. Only place IDs may be saved.
- Places may only be shown on a Google map. With no map key, the app shows the list alone.
- The Google Maps logo and any supplier it names must stay next to the data, unaltered.
- The app must have public terms and privacy pages that link to Google's. Have someone review
  `src/app/terms` and `src/app/privacy`, and add a contact address, before launch.
- A Google billing address in the European Economic Area comes with different terms. Check them
  first: showing places on a map may not be allowed.

## Check it

```bash
npm run typecheck && npm run lint && npm test
npx playwright install chromium   # first time only
npm run build && npm run test:e2e
```

## Where things are

| Path | What it does |
|---|---|
| `src/app/(flow)` | Home, dish, places and place screens |
| `src/app/api` | `scan`, `places` and `places/[id]` endpoints |
| `src/lib/schema` | Shapes that AI and place data must match |
| `src/lib/identify`, `src/lib/places` | Claude and Google, with demo stand-ins |
| `src/lib/links.ts` | Directions, phone and delivery search links |
| `src/lib/evidence.ts` | Decides when an exact restaurant may be named |
| `src/lib/allergens.ts` | Removes allergen-safety claims from AI text |
| `src/lib/clean-photo.ts` | Re-encodes photos on the server and drops their metadata |
| `src/lib/rate-limit.ts` | 10 scans, 30 searches and 60 place pages per address every 10 minutes |

## Known limits

- The rate limit lives in one server's memory. Phase 3 moves it to Postgres.
- Reloading the page loses the current scan. Phase 3 adds saved scans.
- HEIC photos work only in browsers that can open them, such as Safari.
