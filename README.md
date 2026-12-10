# PT Exeed Indo Jaya — Project Dashboard

SvelteKit 3 + TypeScript + Prisma 7 (SQLite).

## Run (development)

```sh
npm install            # also runs svelte-kit sync + prisma generate
npx prisma migrate dev # creates / updates dev.db
npm run dev            # http://localhost:5173
```

On the very first visit `/login` asks you to create the Admin account. The Admin adds everyone else at **Users**.
Everyone can change their own password under **My account** (click your name, top right).

## Workflow & roles

| Role | Can change |
|---|---|
| Sales | creates deals, edits title/customer, **prices and submits the BoQ**, sets status — **WON creates the project automatically** (a deal with a project stays WON) |
| Technical | SOW (template upload) + raw BoQ (parts & qty, no prices; locked once Sales submits); ticks SOW tasks done; submits Kick-off presentation / MoP on the project |
| Project Admin | project status, checks finished SOW tasks, work orders (with the BoQ items to install / maintain) |
| Admin | delivery orders from the BoQ (and cancelling them), users |
| General Manager | read-only; sees open issues in *My to-do* |
| Technical + Project Admin | log an issue on any SOW task |

BoQ prices are visible to Sales and the General Manager only — they are stripped on the server for everyone else (`src/lib/server/boq.ts`).

Technical users belong to a **division** (Infrastructure, Network, Cyber Security; set on **Users**). Sales ticks the divisions involved when creating a deal. With two or more divisions the deal's *Scope of Work* and *Bill of Quantity* are split per division (sub-tabs); each Technical user edits and ticks only their own division's part. Sales submits the BoQ of all divisions at once.

Permissions live in `src/lib/roles.ts` and are enforced server-side in every form action (`authorize()`).
The dashboard's **My to-do** card is role-specific (`src/lib/server/todo.ts`).

## SOW template → progress page

- Download the template on a deal's *Scope of Work* tab (served from `templates/SOW-template.xlsx`, login required).
- Only the **first sheet** is read. Expected layout: a header row starting with `TASK` (columns *Assigned To, Task Progress, Milestone, Issue, START, DAYS*); a row with a *Milestone* value starts a phase; a row with TRUE/FALSE in *Task Progress* is a task; other named rows are sub-groups; everything after the "…excluded…" line is the exclusion list. *Site* and *PIC* come from the top header.
- Re-uploading replaces the SOW but keeps Done / Checked / Issue recorded in the app for tasks with the same phase + group + name.
- Project progress = % of SOW tasks done → `/projects/:id/progress` (phases, Gantt timeline, checklist, issues).

## Printing

Delivery orders and work orders have a **Print / PDF** button (A4; choose "Save as PDF" in the print dialog).
Company name, address and logo: `src/lib/brand.ts` (logo file `src/lib/assets/exeed-logo.png`).

## Production

```sh
npm run build
npx prisma migrate deploy
ORIGIN=https://your-host BODY_SIZE_LIMIT=52428800 node build
```

- Serve over **HTTPS** — the session cookie is `secure` outside dev, so on plain HTTP login silently bounces back to `/login`.
- `BODY_SIZE_LIMIT` lets 50 MB document uploads through (adapter-node default is 512 KB).
- Behind a reverse proxy (nginx, IIS, Caddy…) also set `ADDRESS_HEADER=X-Forwarded-For` (and `XFF_DEPTH` if several proxies). The login throttle locks *IP + email* for 15 min after 5 wrong passwords; without the header every user shares the proxy's IP, so anyone could lock a colleague out.
- The `templates/` folder must sit next to `build/` (or set `TEMPLATE_DIR`).
- Env vars: `DATABASE_URL` (default `file:./dev.db`), `UPLOAD_DIR` (default `./uploads`), `TEMPLATE_DIR` (default `./templates`).
- **Email notifications**: when a deal involves a division (on create, or when a division is added later) its active Technical users get an email with links to the SOW and BoQ. Set `SMTP_URL` (e.g. `smtps://user:password@smtp.office365.com:465`) and `MAIL_FROM` (e.g. `"Exeed Project Dashboard <dashboard@exeed.co.id>"`). Without `SMTP_URL` the mails are only printed in the server log.
- Back up `dev.db` and `uploads/` together.

## Checks

`npm test` (roles, SOW parser on the real template, login throttle) · `npm run check` (types).
