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

## Refresh

Run `npm run refresh` with curl installed. The script requests aggregated data in seven-day batches from the public Socrata API and replaces `app/data.json` after validation. Each pair is [requests, closed within seven days]. Review the diff, rebuild and commit the snapshot. No live queries or scheduled jobs run in the deployed app. Add new annual dataset IDs in `scripts/refresh.mjs` and update the source links when available.

## Hosting

Import this repository as a standalone Next.js project on Vercel. Leave NEXT_PUBLIC_BASE_PATH unset for root hosting. To mount under /la-city-maintenance, set NEXT_PUBLIC_BASE_PATH=/la-city-maintenance for both build and runtime and forward that path and all descendants to this project with the prefix intact.
