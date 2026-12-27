---
name: start-task
description: >
  Start any new task (bug, feature, chore, etc.) by syncing main and creating a fresh branch.
  Use this skill whenever the user says "start", "begin", "new task", "new feature", "new fix",
  or anything that implies starting work. Always branch from main — never work directly on it.
---

# Start Task

Every piece of work — bug fix, feature, chore, refactor — begins here. Never modify main directly.

## Step 1 — Identify the branch prefix

Ask the user what kind of task this is, then pick the prefix:

| Type     | Prefix     | Example                        |
|----------|------------|--------------------------------|
| Bug fix  | `fix/`     | `fix/session-log-crash`        |
| Feature  | `feat/`    | `feat/athlete-progress-chart`  |
| Chore    | `chore/`   | `chore/update-dependencies`    |
| Refactor | `refactor/`| `refactor/auth-middleware`     |

Branch name format: `<prefix><kebab-case-description>` — short but descriptive.

## Step 2 — Sync and branch from main

```bash
cd <project-root>
git checkout main
git pull -rebase origin main
git checkout -b <prefix>/<short-description>
```

Confirm the branch was created:
```bash
git branch --show-current
```

## Step 3 — Create the manual-testing checklist

Overwrite (or create) `CHECKLIST.html` (project root) with a fresh checklist for this branch. The file is
gitignored: it lives only on this machine and is never committed.
One file, reused by every branch: it is reset to blank when the branch ends (see `finish-task`).

Requirements:
- `<title>` and `<h1>` = `Checklist - <branch-name>` (e.g. `Checklist - feat/account-and-invite-fix`).
- Single self-contained HTML file (inline CSS/JS, no dependencies), readable on a phone.
- Sections: **Cambios realizados** (what the branch changes, one line each; empty at start),
  **Pasos de prueba** (step-by-step manual tests, each `<input type="checkbox">` + the exact
  steps, account to use and expected result), **Regresión** (smoke checks of unrelated areas).
- Checkbox state persists in `localStorage` under a key containing the branch name, plus a
  "Reiniciar marcas" button that unticks everything.
- Every test step has a "+" button that opens a feedback note (saved in `localStorage`), plus a
  "Copiar feedback" button that copies all notes as text for the user to paste into the chat.
- At this point it only has the title and empty sections; `plan` and `testing` fill it in.

## Step 4 — Confirm with the user

Tell the user:
- Which branch was created
- That `CHECKLIST.html` was created for it
- What the next recommended phase is (`investigate`)

---

## Workflow

The full task workflow is:

1. **start-task** — sync main, create branch + `CHECKLIST.html` (this skill)
2. **investigate** — understand the code before changing it
3. **plan** — propose concrete code changes and get user approval
4. **testing** — verify the change works; keep `CHECKLIST.html` up to date
5. **commit** — update README.md if needed, stage, and commit
6. **finish-task** — ask to reset `CHECKLIST.html`, then merge or open a PR, then optionally delete the branch

---

⏸️ **Always stop here.** Ask: *"Branch `<name>` is ready. Want to move to the investigate phase?"*
