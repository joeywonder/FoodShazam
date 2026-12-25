# Aduanipa

Take a photo of a dish, find out what it is and see places nearby that are likely to serve it.

**Status: Phase 1.** Dish results and restaurants are fake. The app can't recognise photos yet.

## Run it

Needs Node 22 or later. No keys or accounts.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Use the "Demo mode" box on the home screen to choose an outcome.

Phones only share their location over HTTPS or on `localhost`, so test that on a deployed copy.

## Check it

```bash
npm run typecheck && npm run lint && npm test
npx playwright install chromium   # first time only
npm run build && npm run test:e2e
```

## Where things are

| Path | What it does |
|---|---|
| `src/app/(flow)` | Home, dish and places screens |
| `src/app/api` | `scan` and `places` endpoints |
| `src/lib/schema` | Shapes that AI and place data must match |
| `src/lib/identify`, `src/lib/places` | Data sources: mock now, Claude and Google in Phase 2 |
| `src/lib/evidence.ts` | Decides when an exact restaurant may be named |
| `src/lib/allergens.ts` | Removes allergen-safety claims from AI text |
| `src/lib/clean-photo.ts` | Re-encodes photos on the server and drops their metadata |
| `src/lib/rate-limit.ts` | 10 scans and 30 searches per address every 10 minutes |

## Known limits

- The rate limit lives in one server's memory. Phase 3 moves it to Postgres.
- Reloading the page loses the current scan. Phase 3 adds saved scans.
- HEIC photos work only in browsers that can open them, such as Safari.
