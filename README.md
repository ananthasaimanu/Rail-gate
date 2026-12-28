# RailGate India

RailGate is an installable mobile web app for finding Indian railway level crossings, viewing reported or estimated gate status, bookmarking gates, and managing a private directory of crossings. It uses Next.js, PostgreSQL, and Drizzle. It is not an official railway service or a substitute for a physical crossing signal.

## Run locally

1. Run `npm install`.
2. Run `npm run dev` and open `http://localhost:3000`. The homepage (Explore, search, bookmarks, and "Near me") runs on the bundled sample directory and needs no database.

For the server-side database features, set `DATABASE_URL` for PostgreSQL, then run `npx drizzle-kit push`. The provided `drizzle.config.json` defaults to the bundled local database; adjust its connection setting if using a different instance.

## Hosting (fixing the GitHub Pages 404)

The site previously returned **404** on GitHub Pages because the repository contained only loose source files: there was no Next.js `app/` directory to build a page from, no static `index.html`, and no workflow for Pages to deploy. All three are now in place:

- `src/app/page.tsx` is the homepage route, so `next build` produces a real page.
- `next.config.ts` sets `output: "export"`, so the build emits a static site in `out/` that any static host (including GitHub Pages) can serve. No Node server or database is needed to serve the homepage.
- `.github/workflows/pages.yml` builds that static export on every push to `main` and deploys it to GitHub Pages, setting `NEXT_PUBLIC_BASE_PATH` to `/<repository-name>` so asset links work under `https://<user>.github.io/<repo>/`.

To publish: merge to `main`, then in **Settings → Pages** set the source to **GitHub Actions** and wait for the "Deploy to GitHub Pages" workflow run to finish. The curated sample directory is what the static homepage shows; the database-backed features below (`POST /api/feed`, accounts, live registry) require a Node server with `DATABASE_URL` set and cannot run on GitHub Pages.

The app seeds a small sample directory on first access. The Explore page starts with six Bengaluru examples; other example cities are searchable by name. Sample locations, codes, and statuses are illustrative. Production coverage is limited to the crossings loaded from an authorized registry. Once a live registry is imported, discovery uses that registry instead of the sample directory. HTTPS is required for location features and installation outside localhost.

On Android, install using Chrome's **Install app** / **Add to Home screen** menu. On iPhone, use Safari's **Share → Add to Home Screen**. The service worker does not cache gate statuses or account pages.

## Connect an authorized data provider

Set secrets in the server environment, not in browser code:

- `RAILGATE_FEED_KEY` — imports the verified crossing directory and actual open/closed reports from a railway operator.
- `RAILGATE_TRAIN_FEED_KEY` — submits train motion matched to crossings by an authorized train data provider. Do not send station proximity as if it identifies a crossing.
- `RAILGATE_TRAFFIC_FEED_KEY` — submits aggregate vehicle counts from an authorized cellular or fleet provider. Do not submit tower IDs, subscriber IDs, raw device traces, or phone numbers.

Send `POST /api/feed` with `Authorization: Bearer <the corresponding secret>` and `Content-Type: application/json`. A batch accepts at most 120 items. Import crossings before sending their signals. All timestamps should be ISO 8601, including the offset, such as the current UTC timestamp. The following shapes list representative values:

- `crossings`: `{ key, name, code, locality, city, state, latitude, longitude }[]`. `key` must be stable and unique across India: use lowercase letters, digits, hyphens, or underscores, start with a letter or digit, and keep it at or below 80 characters. One example is `blr-132`. States and union territories must use their full names.
- `signals` from the railway: `{ gateKey: "blr-132", source: "railway", observedAt, status: "closed" }[]`. The status must be `open` or `closed`, and it must be the actual observed barrier position.
- `signals` from a train feed: `{ gateKey: "blr-132", source: "train", observedAt, motion: "approaching", distanceMetres: 800 }[]`. Motion is `approaching`, `passing`, or `clear`. Use distance along the matching track, not cell-tower radius or distance to a station.
- `signals` from an aggregate provider: `{ gateKey: "blr-132", source: "cellular", observedAt, stoppedVehicles: 8, dwellSeconds: 75 }[]`. Counts below five are suppressed when stored. Estimate dwell for the stationary cluster, not the overall traffic average.

The service keeps the latest report per source and gate and ignores older replacements. Recent railway reports expire after five minutes; train hints after four. A recent approaching/passing train or a strong stopped cluster can suggest **Likely closed**, but cannot confirm an opening. Newer signals override a stale or conflicting open report conservatively. Crowd GPS needs at least five distinct signed-in accounts and sixty seconds of qualifying stationary samples on each participating device. Coordinates stay in the browser for stop checks. Stop markers count for five minutes and are cleaned as the service receives new contributions. Nearby search only sends coordinates rounded to 0.01 degrees and does not store them. The browser cannot collect cellular tower identifiers; only an authorized aggregate provider can enable that signal.

RailGate does not poll or scrape the public NTES site and does not ship with a live provider credential. Link to [official train enquiry](https://enquiry.indianrail.gov.in/ntes/) for train running information, not verified crossing state.

Bengaluru map geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), made available under the Open Database License. The map is an overview, not a navigation service.
