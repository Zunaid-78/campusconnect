# Git & GitHub workflow – do this yourself (your history is graded)

The marking scheme checks that **your own** commits, branches, reviews and a merge conflict exist.
Do not squash everything into one commit. Follow these steps over several days.

## 0. Setup
```bash
git init -b main && git add . && git commit -m "chore: initial project scaffold"
# create empty repo on GitHub, then
git remote add origin https://github.com/<you>/campusconnect.git && git push -u origin main
git switch -c develop && git push -u origin develop
```
Protect `main` (Settings → Branches): require a pull request before merging.

## Branch naming: `<type>/<short-description>`
`feature/auth`, `feature/event-management`, `feature/venue-booking`, `feature/registration`, `fix/<bug>`, `test/<area>`, `docs/<topic>`, `ci/<topic>`.

## Commit messages (Conventional Commits)
`feat(auth): hash passwords with bcrypt` · `test(booking): add conflict detection cases` · `fix(registration): block signup after start` · `docs: add UML diagram` · `ci: add coverage artifact`

## TDD rhythm (show it in history)
For each service make 3 commits: `test: <behaviour> (red)` → `feat: implement <behaviour> (green)` → `refactor: <cleanup>`.
(Tip: temporarily move a service's body out, commit the failing test first, then restore.)

## Pull requests (PR template: what, why, how tested)
1. `feature/auth` → `develop` : **accepted** (self-review checklist, CI green, squash or merge).
2. `feature/venue-booking` → `develop` : **revised** — ask a friend/classmate to review, have them *request changes*
   (e.g. "missing capacity check"), push a fix commit, get approval, then merge.
3. One **rejected** PR: e.g. `feature/auto-approve-all` (approve every booking, ignoring conflicts). Reviewer comments why
   (violates conflict rule), **close without merging**. Keep the closed PR link for the report.

## Required merge conflict (deliberate, then document)
```bash
git switch develop && git switch -c feature/readme-a
# edit the first line of the "Features" table in README.md; commit
git switch develop && git switch -c feature/readme-b
# edit the SAME line differently; commit
git switch develop && git merge feature/readme-a          # fast-forward
git merge feature/readme-b                                # CONFLICT
git status                                                # shows both modified
# open README.md, choose/combine between <<<<<<< ======= >>>>>>>
git add README.md && git commit -m "merge: resolve README conflict between feature/readme-a and -b"
```
Screenshot `git status`, the conflict markers, and the resolved `git log --graph --oneline`.
Write a note in the report: which lines, why they clashed, how you resolved it.

## Evidence to screenshot
`git log --graph --oneline --all`, PR list (open/merged/closed), a review with "Changes requested", Actions run (green),
coverage artifact, Issues/Projects board if used.

## Releases
Tag when done: `git tag -a v1.0.0 -m "CampusConnect 1.0" && git push --tags` and create a GitHub Release.
