# CampusConnect – Project Report
CSE 3206 Software Engineering Sessional · RUET · Name: ______ · Roll: ______ · Repo: ______

> Fill every `[ ]` with your own evidence (screenshots, links, numbers). Sections 1–5 are drafted from the actual code.

## 1. Requirements
### 1.1 Functional requirements
| ID | Requirement | Module |
|----|-------------|--------|
| FR1 | Users register and log in; passwords stored hashed | Auth |
| FR2 | Roles STUDENT, ORGANIZER, ADMIN restrict pages and APIs; ADMIN cannot be self-registered | Auth |
| FR3 | Organizer creates/edits events (draft), publishes, cancels | Events |
| FR4 | Admin manages venues (name, type, capacity, location) | Venues |
| FR5 | Organizer requests a venue for an event; system detects time conflicts and capacity violations | Booking |
| FR6 | Admin approves/rejects pending bookings | Booking |
| FR7 | Student registers/cancels for published events within capacity | Registration |
| FR8 | Organizer marks attendance after event start | Registration |
| FR9 | Users receive notifications on registration, booking decisions, cancellations | Notifications |
| FR10 | Admin views participation report (fill rate, attendance rate) | Analytics |

### 1.2 Non-functional requirements
Security (bcrypt, JWT sessions, server-side authorization), Maintainability (layered, DI, ≥80% coverage), Extensibility (patterns),
Usability (responsive simple UI), Reliability (notification failure never breaks a transaction; unique constraint prevents duplicate registration),
Portability (Docker Postgres), Performance (indexed booking overlap query).

### 1.3 User stories (acceptance criteria → tests)
* **US1** As a student I want to register for an event so that I secure a seat. *AC: fails when full / started / duplicate.* → `registration.test.ts`
* **US2** As an organizer I want to request an auditorium so that my event has a venue. *AC: pending until admin approves.* → `booking.test.ts`
* **US3** As an admin I want to see participation so that I can plan facilities. → `analytics.test.ts`
* **US4** As an organizer I want attendees notified of cancellation. → `event.test.ts`
* **US5** As an admin I want to add venues. → `venue.test.ts`

### 1.4 Use case summary
Actors: Student, Organizer, Admin. Use cases: Register/Login (all) · Browse events (all) · Register/Cancel registration (Student) ·
Create/Publish/Cancel event, Request venue, Mark attendance (Organizer) · Manage venues, Decide booking, View analytics (Admin).
`[ ] Insert use-case diagram (draw.io / PlantUML).`

### 1.5 Prototype
`[ ] Insert screenshots of the running pages: Login, Events, My events, Bookings, Analytics (or Figma wireframes drawn before coding).`

## 2. Process model: Incremental
Core functions are known, but features depend on each other (auth → events → booking → registration → analytics), so each increment
delivers a working, tested slice:
| Increment | Delivered | Branch |
|-----------|-----------|--------|
| 1 | DB schema, auth, roles | feature/auth |
| 2 | Events + venues | feature/event-management |
| 3 | Booking + strategies | feature/venue-booking |
| 4 | Registration + attendance | feature/registration |
| 5 | Notifications + analytics + CI | feature/notifications, ci/github-actions |

*Rejected: Waterfall* – requirements for notifications/approval rules changed while coding; late feedback is costly.
*Rejected: Scrum* – single developer, no product owner/sprint ceremonies; incremental keeps the discipline without overhead.

## 3. Architecture & design patterns
Layered: Presentation (`src/app`) → Application (`src/services`) → Domain (`src/domain`, `src/patterns`) → Data (`src/repositories`, Prisma/PostgreSQL).

### 3.1 UML class diagram (Mermaid – render on GitHub or mermaid.live, export PNG for the report)
```mermaid
classDiagram
  direction LR
  class NotificationProvider { <<interface>> +channel +send(msg) }
  class EmailAdapter { -client: SmtpClient +send(msg) }
  class SmsAdapter { -gateway: SmsGateway +send(msg) }
  class InAppProvider { -repo: NotificationRepository +send(msg) }
  class SmtpClient { <<interface>> +sendMail(opts) }
  class SmsGateway { <<interface>> +postSms(num, text) }
  class NotificationProviderFactory { +create(channel) NotificationProvider }
  class NotificationService { +notify(userId,title,msg,channels) }
  NotificationProvider <|.. EmailAdapter
  NotificationProvider <|.. SmsAdapter
  NotificationProvider <|.. InAppProvider
  EmailAdapter --> SmtpClient : adapts
  SmsAdapter --> SmsGateway : adapts
  NotificationProviderFactory ..> NotificationProvider : creates
  NotificationService --> NotificationProviderFactory

  class ApprovalStrategy { <<interface>> +name +decide(req) Decision }
  class ManualApprovalStrategy
  class AutoApprovalStrategy
  class AdminOverrideStrategy
  class ApprovalStrategyResolver { +resolve(req) ApprovalStrategy }
  ApprovalStrategy <|.. ManualApprovalStrategy
  ApprovalStrategy <|.. AutoApprovalStrategy
  ApprovalStrategy <|.. AdminOverrideStrategy
  ApprovalStrategyResolver --> ApprovalStrategy

  class BookingService { +request() +decide() +list() }
  class EventService { +create() +update() +publish() +cancel() }
  class RegistrationService { +register() +cancel() +markAttendance() }
  class AnalyticsService { +overview() }
  class AuthService { +register() +authenticate() }
  class VenueService { +create() +list() }
  BookingService --> ApprovalStrategyResolver
  BookingService --> NotificationService
  EventService --> NotificationService
  RegistrationService --> NotificationService
  BookingService --> BookingRepository
  EventService --> EventRepository
  RegistrationService --> RegistrationRepository
  AnalyticsService --> RegistrationRepository
  AuthService --> UserRepository
  VenueService --> VenueRepository
```

### 3.2 Factory (Creational)
* **Problem:** services must send via different channels without knowing concrete classes or their construction details.
* **Implementation:** `NotificationProviderFactory.create(channel)`.
* **Rejected alternative:** `if/else` + `new` inside `NotificationService` – every new channel edits the service (violates Open/Closed) and makes mocking harder.

### 3.3 Adapter (Structural)
* **Problem:** vendor-style SMTP (`sendMail({from,to,subject,text})`) and SMS (`postSms(number,text)`) APIs are incompatible with our `send({to,subject,body})`.
* **Implementation:** `EmailAdapter`, `SmsAdapter`.
* **Rejected alternative:** calling vendor SDKs directly from services – couples business logic to vendors; switching vendor means touching every service.

### 3.4 Strategy (Behavioral)
* **Problem:** approval rules differ (auditorium needs admin review; classrooms auto-approve; admin bookings bypass review).
* **Implementation:** `ApprovalStrategy` + `ApprovalStrategyResolver`.
* **Rejected alternative:** a big `switch(venue.type)` inside `BookingService.request` – grows unbounded, hard to unit-test each policy in isolation.

## 4. Testing
### 4.1 TDD
Each service was developed red → green → refactor; commit history shows `test:` before `feat:` (see Git log screenshot). `[ ] Insert screenshot]`
### 4.2 Mocks
All repositories (DB), the notifier (email/SMS network), the password hasher and the clock are replaced with `vi.fn()` mocks / fakes in `tests/helpers.ts`,
so tests run in milliseconds without PostgreSQL or network. The injectable clock (`now()`) makes time-dependent rules deterministic.
### 4.3 Coverage summary
Run `npm run test:coverage` and paste the table: `[ ] Statements __% · Branches __% · Functions __% · Lines __%`. Thresholds in `vitest.config.ts` fail the build below 80%.
### 4.4 Selenium
`e2e/login.e2e.test.ts`: login success, login failure, role-based redirect. `[ ] Screenshot of passing run.`
### 4.5 Test case table (examples)
| ID | Case | Expected | Test |
|----|------|----------|------|
| T1 | Register with 5-char password | ValidationError | auth.test |
| T2 | Public sign-up as ADMIN | Becomes STUDENT | auth.test |
| T3 | Register for full event | ConflictError | registration.test |
| T4 | Overlapping approved booking | REJECTED | booking.test |
| T5 | Organizer edits other's event | ForbiddenError | event.test |

## 5. Configuration management
`[ ]` Insert: branch list, `git log --graph`, accepted PR, revised PR (changes requested → fix → approve), rejected PR, merge-conflict note
(files, cause, resolution – see `docs/GIT_WORKFLOW.md`), README, release tag.

## 6. New tool/technique: GitHub Actions CI/CD
* **Why:** automates type-check, tests, coverage, build on every PR so broken code cannot merge.
* **Alternative compared:** Jenkins – powerful but needs a self-hosted server and plugin maintenance; Actions is hosted, YAML-in-repo, free for public repos, and integrates natively with PR checks.
* **Real use:** `.github/workflows/ci.yml`; branch protection requires the `test` job. `[ ] Screenshots: green run, a deliberately failing run you fixed, coverage artifact.]`
* **Optional second tool:** Swagger/OpenAPI documentation of `/api/*`.

## 7. Database design
ER summary: User 1–* Event (organizer); Venue 1–* Event; Event 1–* Booking; Event 1–* Registration *–1 User; User 1–* Notification.
Constraints: unique email, unique (eventId,userId), index on booking (venue, time). `[ ] Insert ER diagram (prisma-erd-generator or draw.io).`

## 8. Known limitations / future work
Email/SMS use console stand-ins; no password reset; no recurring events; no event editing UI (service supports it); pagination.

## 9. Test results & demo evidence
`[ ] Paste test output, CI screenshot, demo screenshots.`

## 10. AI usage statement (required)
State honestly: "An AI assistant (Claude) generated the initial scaffold, tests and documents drafts. I ran, debugged and modified the code
(list what you changed), and I can explain every part." Keep this true.
