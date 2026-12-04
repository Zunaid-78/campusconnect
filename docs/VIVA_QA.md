# Viva preparation
**Walk-through (5 min demo):** login as organizer → create event → publish → request Room 301 (auto-approved) and Central Auditorium (pending) → login as admin → approve → login as student → register → organizer marks attendance (needs event start in the past: seed/adjust date) → admin analytics → show GitHub Actions run.

| Question | Short answer |
|----------|--------------|
| Why layered architecture? | Separation of concerns; services testable without HTTP/DB. |
| Where are business rules? | `src/services/*`, never in routes/pages. |
| Why repository interfaces? | Dependency inversion → mocks in tests, swappable DB. |
| Explain Factory here | `NotificationProviderFactory.create(channel)` hides construction; new channel = one case. |
| Explain Adapter here | `EmailAdapter` converts our `send()` into SMTP's `sendMail()`. |
| Explain Strategy here | Approval policy swapped at runtime by `ApprovalStrategyResolver`. |
| Why a mock, not a stub or the real DB? | Isolate unit, assert interactions (e.g. notify called), fast and deterministic. |
| How is time tested? | Injected `now()` clock. |
| How do you prevent double-booking? | Overlap query `start < otherEnd && end > otherStart` on approved bookings, re-checked at admin approval. Note: a DB-level exclusion constraint would make it race-proof (future work). |
| How are passwords stored? | bcrypt hash (salted, cost 10); never returned by services. |
| How is authorization enforced? | Middleware (routes) + `assertRole/isOwnerOrAdmin` in services (defence in depth). |
| What does CI do? | Install → prisma generate → type-check → tests+coverage → build on every push/PR. |
| What is TDD? | Red (failing test) → green (minimal code) → refactor. Show commit history. |
| A limitation? | Console email/SMS; booking race condition; no pagination. |
| Which parts did AI write? | Be honest; explain any file the examiner opens. **Read every file before viva.** |
