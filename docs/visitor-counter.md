# Portfolio visitor counter

The footer displays only a small blue number, with no visible label or tooltip.
It is public, not an authenticated owner-only dashboard.

## What it counts

One anonymous first-party browser ID, stored in localStorage, counts once for
the lifetime of the database. Refreshes, repeat visits, React Strict Mode and
concurrent tabs do not increment an existing ID. Clearing site data, private
browsing, another browser or another device can count as a new visitor. This
is a browser-based estimate, not a count of verified people. It starts when
the feature goes live and cannot reconstruct past traffic.

No names, emails, IP addresses, fingerprints or raw IDs are stored in D1;
only a SHA-256 hash of a random UUID. Most non-JavaScript crawlers and common
bot user agents are excluded. This is not an abuse-proof analytics service:
a determined client could submit new IDs. When persistent browser storage is
blocked or the API fails, the number stays hidden rather than showing fake data.

## Local development

Run `npm run dev` and open [localhost:4321](http://localhost:4321/).
On loopback, the [route](../app/api/visitors/route.ts) keeps hashes in memory
for the life of the server process. This also applies to a loopback preview.
To check the SQL schema separately, run
`npx wrangler d1 migrations apply piyush-visitors --local`.

## Production

The `piyush` Worker binds `VISITORS_DB` to its own `piyush-visitors` D1 database.
The [initial migration](../migrations/visitors/0001_unique_visitors.sql) sets up
the unique key, the aggregate row and the insert trigger. Each registration
batches an insert and a read of the total in one transaction.

Add schema changes as new files in `migrations/visitors/`. Test them locally
first. With D1 write access on the production account, review pending changes
using `npx wrangler d1 migrations list piyush-visitors --remote` and apply them
with `npx wrangler d1 migrations apply piyush-visitors --remote` before deploying
code that needs the new schema. The app deployment itself leaves D1 data intact.
