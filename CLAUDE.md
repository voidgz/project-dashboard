# Notes for Claude — PT Exeed Indo Jaya Project Dashboard

Read README.md for what the app does. This file is the stuff that is NOT obvious from the code.

## Working with the owner
- The owner writes in **Indonesian**; reply in Indonesian. UI text and code stay English.
- The owner runs `npm run dev` on **port 5173 against `dev.db`, which holds REAL company data** (real users, deals, SOW).
  Never test against 5173 or `dev.db`. Never `prisma migrate reset` it without an explicit "yes, wipe it" from the owner.
- Logo/branding: `src/lib/brand.ts` + `src/lib/assets/exeed-logo.png`. Colours in `src/app.css` (`--brand` navy, `--accent` orange).

## Stack gotchas (versions are newer than most docs)
- **SvelteKit 3**: `$app/env` (not `$app/environment`), `Handle` from `@sveltejs/kit/hooks`, `SubmitFunction` from `$app/forms`,
  no `$env/dynamic/private` → use `process.env`. Subpath imports need the extension: `#lib/roles.ts`.
- **Svelte 5 runes** everywhere. Svelte trims whitespace around `{#if}` — write `{` — ${x}`}` when a leading space matters.
- **Prisma 7.10.1 (pinned; npm `latest` is an 8 RC)**: generator `prisma-client` → `src/generated/prisma` (git-ignored),
  config in `prisma.config.ts`, driver adapter `@prisma/adapter-better-sqlite3`.
- After **any** `npm i`, run `npm run prepare` (svelte-kit sync + prisma generate) or `prisma generate` fails on `$app/tsconfig`.
- npm 11 blocks install scripts; approved ones are in `package.json` → `allowScripts`.
- Node ≥ 22 runs the `.ts` tests natively (`npm test`). Windows dev box: refresh PATH in PowerShell before `node`/`npm`.

## Architecture rules
- **Permissions**: `src/lib/roles.ts` (pure, tested). Every form action calls `authorize(locals, '<action>')`. GM is read-only.
- **BoQ prices** are for SALES + GM only — strip them on the server with `priced()` / `boqValue()` (`src/lib/server/boq.ts`)
  in every load that returns BoQ items. Technical enters the raw BoQ; Sales prices it and submits (locks Technical edits).
- **Divisions** (INFRASTRUCTURE / NETWORK / CYBER_SECURITY): TECHNICAL users have one; a deal has ≥1 (`DealDivision`).
  SOW + BoQ items carry `division`. Every SOW/BoQ write posts a hidden `division` field and goes through
  `targetDivision()` (`src/lib/server/division.ts`) — checks it belongs to the deal and that Technical edits only their own.
  Multi-division deals: sub-tabs via `?d=`; phases prefixed with `divisionPhases()` on project/progress pages.
- **Email**: `src/lib/server/mail.ts` (nodemailer). Fire-and-forget; never fail an action on mail errors.
  Without `SMTP_URL` mails are only logged (`[mail] …`).
- Forms use `use:enhance={submit()}` (`src/lib/submit.ts`): toasts, `data-confirm` on the form or button, disables the button.
  Actions return `{ message }` for the success toast and throw `error(400|403, msg)` for user-facing failures.
- DO creation runs in `db.$transaction` so two admins cannot over-deliver.
- SOW template parser: `src/lib/sow.ts` (pure) + `src/lib/server/sow-xlsx.ts`. Real template: `templates/SOW-template.xlsx`
  (served at `/templates/sow`, login required — it contains customer/staff names). Re-upload merges progress (`mergeProgress`).

## Migrations (SQLite, real data in dev.db)
1. Edit `prisma/schema.prisma`.
2. Create the migration against a **throwaway DB**: `DATABASE_URL=file:./mig.db npx prisma migrate deploy && DATABASE_URL=file:./mig.db npx prisma migrate dev --create-only --name x`, then delete `mig.db*`.
3. Read the SQL. New required columns / dropped columns need a **backfill** written into the migration (see `*_divisions`).
4. Dry-run on a copy of `dev.db`, check counts + `PRAGMA foreign_key_check`.
5. Back up (`dev.db.bak-<reason>`), then `npx prisma migrate deploy` on dev.db, then `npm run prepare`.

## Testing
- `npm run check` (types, expect 0 errors) · `npm test` (unit).
- E2E (`scripts/e2e.mjs`, ~100 checks, needs an EMPTY db because it does first-run admin setup):
  ```
  DATABASE_URL=file:./smoke.db npx prisma migrate deploy
  DATABASE_URL=file:./smoke.db UPLOAD_DIR=smoke-uploads npx vite dev --port 5174 --strictPort --bypass-lock
  npm run e2e
  ```
  Afterwards stop the server and delete `smoke.db*` + `smoke-uploads`. Recreate the DB for every run.
  Negative cases assert a real 400/403 (`rej()`), not just "error" — a 500 must not pass.
- Production check: `npm run build`, then `ORIGIN=http://localhost:3001 PORT=3001 node build` on a throwaway DB.
- Visual checks were done with headless Edge via playwright-core installed outside the project (not a dependency).

## Known shortcuts / open items
- Login throttle is in-memory (resets on restart; behind a proxy needs `ADDRESS_HEADER`).
- PDF = browser print dialog on `/print` pages, no server-side PDF.
- Mail has no retry/queue. Site/PIC are per deal (last SOW upload wins). WO uses BoQ qty (no per-WO qty).
- Technical to-do matches SOW tasks to users by first name in the "Assigned To" text.
