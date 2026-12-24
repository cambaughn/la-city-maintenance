# LA City Maintenance

Explore monthly MyLA311 requests and seven-day closure rates across 12 Los Angeles maintenance services. Inspired by [Singularity Index](https://singularity-index.org/). Independent project, unaffiliated with the City.

![Dashboard showing monthly trends across Los Angeles](preview.png)

## Run locally

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Open http://localhost:3000. For production run `npm run build` followed by `npm start`.

## Data and interpretation

The City of Los Angeles publishes [2025 cases](https://data.lacity.org/d/73a2-6ar5) and [2026 cases](https://data.lacity.org/d/2cy6-i7zn). April 2025 is the first complete month after the MyLA311 transition. This selection excludes scheduled item pickups and information calls. Each expanded chart lists its exact case types.

- Intake counts case rows by creation month using the city's published timestamps. Repeated reports and reporting behavior affect counts.
- The closure share divides cases closed within 168 hours of creation by all cases in that creation month. Referrals and duplicates can close administratively. Physical conditions and completed repairs cannot be inferred from these figures alone.
- Only full months with a seven-day observation window appear. Changes compare the latest month to the same month one year earlier, using relative percentages for counts and percentage points for rates. Each chart scales independently.

## Automatic refresh

[Refresh MyLA311](https://github.com/cambaughn/la-city-maintenance/actions/workflows/refresh.yml) runs daily at 17:37 UTC. It compares the last seven days before the latest source date with the preceding week. The dashboard flags delays after three missed days. Run it manually from Actions to retry. It queries City aggregates in weekly batches, revisits the previous two months when a new month is eligible and on the 16th, and adds newly eligible months. The city must publish at least seven days into the next month. Each pair in `app/data.json` is [requests, closed within seven days]. No individual records are stored.

The script looks for each new annual MyLA311 Cases dataset in the official catalog. A missing or ambiguous match, incomplete batch, stale source or invalid count fails the job before publication. If the naming convention changes, verify the new schema and adjust the discovery rule in `scripts/window.mjs`. Run `node --test scripts/*.test.mjs` for rollover and integrity checks. Run `npm run refresh -- --full` to recompute older history.

The Next.js server reads the public snapshot from GitHub and regenerates the page on demand with an hourly cache. A failed regeneration leaves the previous successful page available. Browsers receive only the aggregate snapshot and page assets. No database, API keys or redeployments are needed for data changes. A production build needs network access to the published snapshot.

## Hosting

[LA City Maintenance](https://cambaughn.com/la-city-maintenance) is a separate Vercel project. NEXT_PUBLIC_BASE_PATH=/la-city-maintenance is set in production. The personal site forwards the route and its assets to the same path on the dashboard project. Deploy code changes from a linked checkout with `vercel deploy --prod` after testing. Data changes are independent of code deployment.

[Check live dashboard](https://github.com/cambaughn/la-city-maintenance/actions/workflows/check.yml) requests the public URL daily at 22:19 UTC, warming the cache even without visitors. It checks the week ending date, intake count and chart month against the published file. Review failed runs for publication or source delays.
