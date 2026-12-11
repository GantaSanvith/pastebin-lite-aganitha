# Pastebin Lite — Aganitha Take-Home

A small, deployable Pastebin-style application built with Next.js App Router, PostgreSQL (Neon), and server-side route handlers.

> **Confidential assessment:** Keep this repository private. Do not publish the assignment, source, screenshots, or solution publicly. Share the deployed URL and repository only through the submission channel requested by Aganitha.

## Features

- Create text pastes and receive a unique share URL.
- Open a share URL to view the paste.
- Optional time-to-live (`ttl_seconds`).
- Optional maximum number of views (`max_views`).
- A view is consumed only when a valid paste is successfully returned.
- Atomic PostgreSQL `UPDATE … WHERE … RETURNING` for view consumption. This prevents concurrent requests from exceeding the configured view limit.
- Input validation, sensible HTTP status codes, responsive interface, and health endpoint.
- Deterministic clock support for automated tests using `TEST_MODE` and `x-test-now-ms`.

## Stack

- Next.js 15 App Router / React 19
- PostgreSQL via Neon serverless driver
- Plain CSS (no build-time UI framework dependency)
- Node.js 20 or newer recommended

## Run locally

1. Install Node.js 20+.
2. Create a PostgreSQL database (Neon is recommended).
3. Copy `.env.example` to `.env.local` and set `DATABASE_URL`.
4. Install and run:

   ```bash
   npm install
   npm run dev
   ```

5. Open `http://localhost:3000`.

The app creates its table and index automatically on the first API request. The canonical SQL is also in `db/schema.sql`.

## Environment variables

| Variable | Required | Description |
|---|---:|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string. Use the Neon pooled/serverless connection string with SSL enabled. |
| `TEST_MODE` | No | Set to `1` or `true` only in the evaluator/test environment to honor `x-test-now-ms`. |
| `NEXT_PUBLIC_APP_URL` | No | Public origin used when returning the share URL. Example: `https://your-app.vercel.app`. Do not add a trailing slash. |

## API contract

### `POST /api/pastes`

Request JSON:

```json
{
  "content": "Hello from Pastebin Lite",
  "ttl_seconds": 3600,
  "max_views": 10
}
```

`ttl_seconds` and `max_views` are optional positive integers. Omit either field or pass `null` for no limit. `content` must be a non-empty string; maximum size is 1,000,000 characters.

Success (`201`):

```json
{
  "id": "a1b2c3d4e5f6",
  "url": "https://your-app.vercel.app/a1b2c3d4e5f6"
}
```

Validation errors return `400`; oversized content returns `413`; unexpected database errors return `500`.

### `GET /api/pastes/:id`

Success (`200`):

```json
{
  "content": "Hello from Pastebin Lite",
  "remaining_views": 9,
  "expires_at": "2026-12-11T16:00:00.000Z"
}
```

`remaining_views` is `null` when there is no view limit. `expires_at` is `null` when there is no time limit. Each successful GET consumes one view. Missing, expired, or exhausted pastes return `404`.

### `GET /api/healthz`

Returns `200 { "ok": true }` when the database is reachable; otherwise returns `503 { "ok": false }`.

### Share page

`GET /:id` serves the user-facing paste page. It retrieves the paste through the same API and therefore counts as one view.

## Deterministic test clock

When `TEST_MODE=1` (also accepts `true`), API requests may include:

```http
x-test-now-ms: 1797000000000
```

The supplied Unix timestamp in milliseconds is used for expiry comparisons and for calculating a new paste's expiration time. In normal deployments this header is ignored.

## Automated checks

```bash
npm test
npm run build
```

The included unit tests cover request-field validation. For end-to-end verification against a running deployment, use the following examples:

```bash
# Health
curl -i https://YOUR_DOMAIN/api/healthz

# Create a paste
curl -i -X POST https://YOUR_DOMAIN/api/pastes \
  -H 'content-type: application/json' \
  -d '{"content":"hello","ttl_seconds":3600,"max_views":2}'

# Read it (replace ID)
curl -i https://YOUR_DOMAIN/api/pastes/PASTE_ID
```

## Deploy to Vercel

1. Create a **private** GitHub repository and push this project.
2. Import the private repository into Vercel.
3. Add `DATABASE_URL` in Vercel Project Settings → Environment Variables.
4. Add `NEXT_PUBLIC_APP_URL` with the final production origin, for example `https://pastebin-lite-yourname.vercel.app`.
5. Leave `TEST_MODE` unset or set it to `0` in production.
6. Deploy. Verify `/api/healthz`, create a paste, and open the returned URL.
7. Submit the deployed URL and any requested source link through the confidential form.

## Design and implementation notes

- The database is the source of truth; paste content is not stored in process memory.
- IDs are generated server-side using cryptographically secure randomness.
- SQL values are parameterized by the Neon tagged-template API.
- The read operation increments the view count and returns content in one conditional SQL statement. PostgreSQL serializes conflicting updates and rechecks the `WHERE` predicate, so only the allowed number of successful reads can occur.
- Expiration is checked at read time; expired rows may remain in the database but are inaccessible. This avoids a cleanup job being required for correctness.
- No authentication is included because the exercise describes anonymous paste creation and sharing.

## Before submission

- [ ] Add the real Neon `DATABASE_URL` to Vercel (never commit it).
- [ ] Deploy and test both API endpoints and browser share page.
- [ ] Test TTL and max-view behavior against the live deployment.
- [ ] Keep the repository private and do not post the assignment publicly.
- [ ] Review every file and be ready to explain the SQL concurrency behavior and test-clock implementation.
