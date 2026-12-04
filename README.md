# CampusConnect – University Event & Facility Management System

CSE 3206 Software Engineering Sessional, RUET. A web app where students register for campus events,
organizers create events and request venues, and admins approve bookings and view participation analytics.

**Stack:** Next.js 14 (App Router) · React · TypeScript · Next.js API routes · PostgreSQL · Prisma · NextAuth · Vitest · Selenium · GitHub Actions

## Features (6 modules)
| # | Module | Highlights |
|---|--------|-----------|
| 1 | Auth & roles | Register/login, bcrypt hashing, STUDENT / ORGANIZER / ADMIN, route + API authorization |
| 2 | Events | Create (draft) → publish → cancel, validation, ownership rules |
| 3 | Venues | Admin manages classrooms, auditoriums, seminar rooms |
| 4 | Facility booking | Conflict detection; approval via swappable **Strategy** policies |
| 5 | Registration | Capacity limits, cancel/re-register, attendance marking |
| 6 | Notifications & analytics | In-app/email/SMS via **Factory + Adapter**; admin participation report |

## Quick start
Prerequisites: Node 20+, Docker (or a local PostgreSQL 14+), Git, Chrome (only for Selenium).

```bash
git clone <your-repo-url> campusconnect && cd campusconnect
npm install                       # also runs `prisma generate`
cp .env.example .env              # then set NEXTAUTH_SECRET (openssl rand -base64 32)
docker compose up -d              # PostgreSQL on :5432
npx prisma migrate dev --name init
npm run db:seed                   # demo users + venues
npm run dev                       # http://localhost:3000
```
Commit the generated `package-lock.json` and `prisma/migrations/` folder.

Demo accounts (password `Password123!`): `admin@ruet.ac.bd`, `organizer@ruet.ac.bd`, `student@ruet.ac.bd`.

## Commands
| Command | Purpose |
|---------|---------|
| `npm test` | Unit tests (no database needed – repositories are mocked) |
| `npm run test:coverage` | Tests + coverage summary (thresholds enforced) |
| `npm run lint` | TypeScript type-check |
| `npm run e2e` | Selenium tests (app must be running and seeded) |
| `npm run build` | Production build |

## Architecture (layered)
```
Presentation   src/app/**  (pages, API routes)           <- thin: parse request, call a service
Application    src/services/**                          <- business rules, orchestration
Domain         src/domain/**, src/patterns/**           <- types, errors, permissions, patterns
Data           src/repositories/**  + prisma/schema     <- interfaces + Prisma implementations
Wiring         src/lib/container.ts                     <- only place concrete classes are created
```
Services depend on repository **interfaces**, so tests inject mocks and the DB can be swapped.

## Design patterns
* **Factory** – `patterns/notifications/factory.ts` creates a provider for a channel.
* **Adapter** – `EmailAdapter`/`SmsAdapter` adapt incompatible SMTP/SMS client APIs to one `NotificationProvider`.
* **Strategy** – `patterns/approval/strategies.ts`; booking approval policy chosen per request.

## Extending
* New notification channel: add an adapter + one `case` in the factory.
* New approval policy: implement `ApprovalStrategy`, return it from `ApprovalStrategyResolver`.
* New module: add repository interface → Prisma impl → service → route → page.

## CI/CD
`.github/workflows/ci.yml` runs type-check, unit tests with coverage, and a production build on every push / pull request.

## Documentation
See `docs/` – report, Git workflow guide, learning log, reflection essay guide, viva Q&A.

## AI assistance disclosure
Parts of the initial scaffolding were generated with an AI assistant (Claude) and then reviewed, run and modified by the author. See `docs/REPORT.md` §10.
