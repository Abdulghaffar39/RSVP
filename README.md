# EventRSVP

A premium event RSVP app: create an event, share a link, and let guests RSVP Yes / No / Maybe — with plus-ones, custom questions, waitlists, reminders, and calendar add buttons.

**🔴 Live:** https://d3evdxuslofpf3.cloudfront.net · API: https://hndqr0pvsc.execute-api.us-east-1.amazonaws.com
Demo login: `demo@eventrsvp.app` / `password123`

**📖 Want the full breakdown** — what every technology and every AWS service actually does, what each folder is for, how a request flows end to end? See **[ARCHITECTURE.md](./ARCHITECTURE.md)**. This file below is the quick-reference version.

This repo is split into two independently deployable workspaces:

```
frontend/   Next.js static SPA  → S3 + CloudFront
backend/    Express REST API    → AWS Lambda + API Gateway (deployed manually — see below)
```

Data lives in **MySQL (Amazon RDS)** for structured event/guest records and **DynamoDB** for
per-event view counters. Cover images upload straight to **S3** via presigned URLs.

## Tech stack

**Frontend** (`frontend/`)
- [Next.js 16](https://nextjs.org) (App Router, `output: "export"` — static SPA, no server at runtime)
- [React 19](https://react.dev) + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com) — styling, dark mode
- [next-themes](https://github.com/pacocoursey/next-themes) — light/dark theme toggle
- [lucide-react](https://lucide.dev) — icons
- [clsx](https://github.com/lukeed/clsx) — conditional class names
- Custom `fetch`-based API client + React Context for JWT auth state (no external data-fetching library — see `lib/api-client.ts`, `lib/auth-context.tsx`)

**Backend** (`backend/`)
- Node.js + TypeScript, compiled with `tsc`
- [Express 5](https://expressjs.com) — REST API (native async error handling, unlike Express 4)
- [serverless-http](https://github.com/dougmoscrop/serverless-http) — adapts the Express app to run as a Lambda handler
- [Prisma ORM 5](https://www.prisma.io) — type-safe MySQL access (`prisma/schema.prisma`)
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) — signs/verifies organizer session tokens
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) — password hashing
- [zod](https://zod.dev) — request validation
- [cors](https://github.com/expressjs/cors) — CORS between the S3/CloudFront frontend origin and the API
- [Resend](https://resend.com) — transactional email (RSVP confirmations, reminders), optional
- [AWS SDK v3](https://github.com/aws/aws-sdk-js-v3) — `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`

**Data & storage**
- **MySQL** (Amazon RDS in production, any MySQL 8 server locally) — organizers, events, guests, custom questions/answers
- **DynamoDB** — single table, per-event view counters (fast increment-on-pageview without hitting RDS)
- **Amazon S3** — cover image uploads via presigned `PUT` URLs (client uploads directly, bypassing the API entirely)

**Infrastructure / deployment**
- **AWS Lambda + API Gateway** — backend compute (deployed manually via `aws` CLI — see "Deploying to AWS" below)
- **Amazon S3 + CloudFront** — static hosting for the exported frontend, and for cover image delivery
- `backend/serverless.yml` exists in the repo as an alternative IaC path but is **not** what's currently deployed

**Dev tooling**
- [tsx](https://github.com/privatenumber/tsx) — runs the backend dev server and seed script directly from TypeScript, no build step
- [ESLint](https://eslint.org) — both workspaces
- Prisma CLI — schema push/generate, database seeding

**Third-party APIs used at runtime**
- [api.qrserver.com](https://goqr.me/api/) — generates the day-of check-in QR code (organizer guest-list view)
- Google Maps embed (`maps?output=embed`) — location preview on event forms/pages, no API key needed
- Google Calendar / Outlook deep links + a hand-rolled `.ics` generator — "Add to Calendar" on the confirmation page

## What's stored where

Three different stores, each holding a different *kind* of data on purpose — not just spread
around arbitrarily.

### RDS / MySQL (`eventrsvp-db`) — the source of truth

Five related tables, defined in `backend/prisma/schema.prisma`. Anything that needs to stay
consistent, or that one record depends on another for (an `Event` belongs to a `User`, a
`Guest` belongs to an `Event`), lives here — that's what a relational database is for.

| Table | Columns | What it holds |
|---|---|---|
| `User` | `id`, `name`, `email`, `passwordHash`, `emailReminders`, `createdAt`, `updatedAt` | One row per organizer account. `passwordHash` is a bcrypt hash — the real password is never stored. |
| `Event` | `id`, `slug`, `title`, `description`, `location`, `startsAt`, `endsAt`, `coverImage`, `rsvpDeadline`, `maxGuests`, `allowPlusOne`, `status`, `organizerId`, `createdAt`, `updatedAt` | One row per event. `coverImage` is just the **URL string** pointing at the S3 object — the actual image file is not in this database. `organizerId` is a foreign key into `User`. |
| `CustomQuestion` | `id`, `label`, `required`, `order`, `eventId` | The extra questions an organizer adds to their RSVP form (e.g. "Any dietary restrictions?"). Linked to one `Event`. |
| `Guest` | `id`, `name`, `email`, `status`, `plusOne`, `comment`, `eventId`, `createdAt`, `updatedAt` | One row per person who RSVP'd. `status` is `yes` / `no` / `maybe` / `waitlist`. Unique on `(eventId, email)` — the same email RSVPing twice to the same event updates the existing row instead of duplicating. |
| `Answer` | `id`, `value`, `guestId`, `questionId` | A guest's answer to one custom question. Links a `Guest` to a `CustomQuestion`. |

Deleting an `Event` cascades and deletes its `CustomQuestion`s and `Guest`s (and their
`Answer`s) automatically — that cascade behavior is *why* this data is relational rather than
sitting in DynamoDB.

### DynamoDB (`eventrsvp-event-views`) — one counter, nothing else

The **entire** table schema, from `backend/src/lib/dynamo.ts`:

| Attribute | Type | What it holds |
|---|---|---|
| `eventId` | String (partition key) | Same id as the `Event` row in RDS |
| `viewCount` | Number | How many times that event's public page has been loaded |

That's the whole table — two attributes, one item per event. Every time someone opens a
public event page, the backend fires `UpdateCommand` with `ADD viewCount :inc` (an atomic
increment — safe even if two people load the page at the exact same millisecond). This is
deliberately **not** a column on the `Event` table in MySQL: page views happen far more often
than any other write in this app, and routing that firehose through RDS would mean opening a
new SQL connection/transaction for something as trivial as a counter. DynamoDB is built
exactly for this shape of access (single-key lookup, high write frequency, no relations
needed), and it's cheap enough that this table is "always free" tier at this app's scale.
If DynamoDB is ever unreachable, `getViewCount`/`getViewCounts` swallow the error and return
`0` — a broken view counter should never take down event creation, RSVPs, or anything else.

### S3 — the actual files

| Bucket | What it holds |
|---|---|
| `eventrsvp-uploads-dev` | Cover images, under the `covers/` prefix. The browser uploads directly here via a presigned URL — the file bytes never pass through Lambda. |
| `eventrsvp-frontend-abdulghaffar` | The built frontend (`frontend/out`) — every HTML/CSS/JS file that makes up the website. |

Neither RDS nor DynamoDB ever holds image bytes — only URL strings pointing at S3/CloudFront.

## Architecture

```
┌─────────────┐        ┌──────────────────┐        ┌─────────────┐
│  CloudFront │──────▶ │   S3 (static)     │        │  RDS MySQL  │
│  (frontend) │        │   frontend/out    │        └──────▲──────┘
└─────────────┘        └──────────────────┘               │
       │                                                   │
       │ fetch() with JWT Bearer token                     │
       ▼                                                   │
┌─────────────┐        ┌──────────────────┐        ┌───────┴─────┐
│ API Gateway │──────▶ │  Lambda (Express)│──────▶ │   Prisma    │
└─────────────┘        │  backend/src     │        └─────────────┘
                        └────────┬─────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
              DynamoDB      S3 (uploads)   Resend (email)
             (view counts)  (cover images)  (optional)
```

Because the frontend is a pure static export, there's no Next.js server at runtime — every
page fetches its data client-side from the API using a JWT stored in `localStorage`
(see `frontend/src/lib/auth-context.tsx` and `api-client.ts`). Routes that used to be dynamic
segments (`/e/[slug]`, `/dashboard/events/[id]/edit`) are now query-string routes
(`/e?slug=`, `/dashboard/events/edit?id=`) since static export can't pre-render pages for
event/guest IDs that don't exist yet at build time.

## Local development

You need Node 20+, and either a local MySQL server or a connection string to a remote one
(RDS, PlanetScale, Docker, etc.) — this repo has no embedded database.

### Backend

```bash
cd backend
npm install
cp .env.example .env        # fill in DATABASE_URL and JWT_SECRET at minimum
npm run db:push             # create tables from prisma/schema.prisma
npm run db:seed             # demo organizer: demo@eventrsvp.app / password123
npm run dev                 # http://localhost:4000
```

`VIEWS_TABLE_NAME` / `UPLOADS_BUCKET_NAME` point at real AWS resources — for local dev
without AWS access, view-count increments and image uploads will simply fail without
crashing the rest of the app (everything else works against MySQL alone).

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:4000
npm run dev                 # http://localhost:3000
```

Visit `http://localhost:3000`, sign up or log in with the seeded demo account.

## Deploying to AWS

**This project is currently deployed manually** (individual `aws` CLI / console steps per
resource) rather than via `backend/serverless.yml` — that file exists in the repo but isn't
used by the live deployment. The full manual walkthrough, written for this exact codebase,
is in **[AWS_DEPLOYMENT_STEPS.txt](./AWS_DEPLOYMENT_STEPS.txt)**. Short version:

### Live resources (current deployment)

| Piece | Resource name | Notes |
|---|---|---|
| Database | `eventrsvp-db` (RDS MySQL) | `eventrsvp-db.ca1mseeyo4mh.us-east-1.rds.amazonaws.com` |
| View counters | `eventrsvp-event-views` (DynamoDB) | |
| Backend compute | `eventrsvp-api` (Lambda, Node.js 24.x) | Handler: `dist/lambda.handler` |
| Backend URL | `eventrsvp-api` (API Gateway HTTP API) | https://hndqr0pvsc.execute-api.us-east-1.amazonaws.com |
| Cover image uploads | `eventrsvp-uploads-dev` (S3) | fronted by CloudFront `d1e9zkj7ap4vxv.cloudfront.net` |
| Frontend files | `eventrsvp-frontend-abdulghaffar` (S3) | fronted by CloudFront `d3evdxuslofpf3.cloudfront.net` (the live URL) |
| Lambda permissions | `eventrsvp-lambda-role` (IAM) | |

### Redeploying after a code change

**Backend changed?** Rebuild and re-upload the Lambda zip:
```bash
cd backend
npm run build                       # compiles src/ → dist/ (tsconfig.build.json)
# package dist/ + production-only node_modules/ + package.json into lambda.zip
# (see AWS_DEPLOYMENT_STEPS.txt Step 4 for the full trimmed-package process)
aws lambda update-function-code --function-name eventrsvp-api --zip-file fileb://lambda.zip --region us-east-1
```

**Frontend changed?** Rebuild and re-sync to S3:
```bash
cd frontend
npm run build                       # writes frontend/out
aws s3 sync out/ s3://eventrsvp-frontend-abdulghaffar --delete --region us-east-1
aws cloudfront create-invalidation --distribution-id E3FANKWS355J0N --paths "/*"
```

**Environment variables changed?** Edit `backend/env-vars.json`, then:
```bash
cd backend
aws lambda update-function-configuration --function-name eventrsvp-api --environment file://env-vars.json --region us-east-1
```

### If deploying to a fresh AWS account instead

Follow **[AWS_DEPLOYMENT_STEPS.txt](./AWS_DEPLOYMENT_STEPS.txt)** top to bottom — it covers
RDS, DynamoDB, the IAM role, Lambda, API Gateway, CloudFront (both distributions), and the
SPA routing gotcha (403/404 → `/index.html` → `200`), all as manual console/CLI steps with
no IaC tooling required.

## Environment variables

**backend/.env**

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | MySQL connection string (RDS in prod) |
| `JWT_SECRET` | Yes | Signs organizer session tokens — `openssl rand -hex 32` |
| `FRONTEND_URL` | Yes | Allowed CORS origin(s), comma-separated |
| `AWS_REGION` | Yes | Region for the DynamoDB/S3 SDK clients |
| `VIEWS_TABLE_NAME` | Yes | DynamoDB table for view counters |
| `UPLOADS_BUCKET_NAME` | Yes | S3 bucket for cover image uploads |
| `UPLOADS_PUBLIC_BASE_URL` | No | CloudFront domain fronting the uploads bucket |
| `RESEND_API_KEY` | No | Falls back to console-logging emails if unset |
| `EMAIL_FROM` | No | Sender address for transactional email |

**frontend/.env.local**

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the deployed backend API |

## Notable features

- Public landing page with a live "Upcoming events" section pulling active events straight from the API
- Organizer dashboard with stat tiles, event cards, and thoughtful empty states
- Create/edit events with cover image upload (direct-to-S3 via presigned URL), map preview, RSVP deadline, guest cap, and custom questions
- Public event page with a Yes/No/Maybe RSVP form, plus-one, and custom question support
- Automatic **waitlisting** once an event's guest cap is reached
- Guest list view: search/filter, inline status editing, CSV export, reminder emails, and a QR code for day-of check-in
- Confirmation page with "Add to Calendar" for Google, Outlook, and Apple (.ics download)
- Full dark mode support and skeleton/empty states throughout

## Known trade-offs

- **No per-event Open Graph tags.** Because the frontend is a static export with no server,
  `/e?slug=...` pages fetch event data client-side after the initial HTML loads. Link
  previews (Slack, iMessage, etc.) will show the generic app-wide description rather than
  the specific event's title/image. Fixing this would mean a CloudFront Function or
  Lambda@Edge that rewrites meta tags per-request — a reasonable next step, but out of
  scope here.
- **No real-time updates.** Guest counts refresh on next fetch/mutation, not via websockets.
- **Lambda + RDS connection handling.** Each cold Lambda instance opens its own MySQL
  connection; under sustained high concurrency you'd want RDS Proxy in front of the
  database to avoid exhausting RDS's connection limit. Not needed at demo scale.
- **Email sending requires `RESEND_API_KEY`.** Without one, emails are logged to the Lambda's
  CloudWatch logs instead of sent.
