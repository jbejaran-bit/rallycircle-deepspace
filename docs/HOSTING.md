# Independent hosting plan: Vercel + Supabase

Status: **Vercel + Supabase free projects exist (created 2026-12-29);
guest demo deployment in progress; no real data has been moved and no
Supabase schema exists yet.** The live app remains the DeepSpace deployment
(`wrangler.toml` app identity, `worker.ts` on Cloudflare Workers). Until
the verification gates at the end pass on the new host, the old host stays
up and stays canonical.

Vercel serving note: `npm run build` is the DeepSpace/Cloudflare build —
it emits the Worker bundle under `dist/<app>/` and the static client
(prerendered `/`, `/privacy`, `/demo`, plus `_spa.html`) under
`dist/client/`. Vercel's default output directory `dist/` therefore has
no `index.html` and every route 404s. `vercel.json` fixes this without
changing the build: it points Vercel at `dist/client`, rewrites `/demo`
and `/privacy` to their prerendered files, and falls back to `_spa.html`
for client routes (excluding `/api/*`, which must 404 honestly until a
backend exists on this host). On Vercel, `prerender.ts` takes the
canonical origin from `VERCEL_PROJECT_PRODUCTION_URL`. Authenticated app
routes are NOT functional on Vercel yet — they need the Supabase data
layer below; only the public pages and the backend-free guest demo are.

Already done in-repo (no logins required):

- `/demo` guest demo (`src/pages/demo.tsx`, `src/lib/guest-demo.ts`): static,
  sample data clearly labelled, local-only RSVP/waitlist simulation, no
  account, no network calls, prerendered like the landing page.
- `.env.example`: placeholder names for the future host. The current
  DeepSpace build reads none of them.

## How the app is coupled to DeepSpace today

Measured on `main` after the US integration merge (PR #34/#35):

| Layer | DeepSpace coupling | Portable part |
| --- | --- | --- |
| Client data | `DeepSpaceAuthProvider` + `RecordProvider`/`RecordScope` in `src/pages/(app)/_layout.tsx`; `useQuery`/`useMutations`/`useAuth`/`useUserLookup` hooks across pages/components (77 files import `deepspace*`) | Pages outside `(app)/` (landing, privacy, demo) mount no providers and are plain static React |
| Records | Collections in `src/schemas.ts`: `users`, `settings`, `sessions`, `rsvps`, `waitlists`, `polls`, `pollVotes`, `notifications`, `notificationPreferences`, `recurringSeries`, `profiles`, `playerStats`, `matchResults`, `resultAudits`, plus SDK `channels`/`messages`/`reactions`/`channelMembers`/`readReceipts` and AI chats | Field definitions in `src/schemas/*.ts` translate directly to tables (below) |
| Server | `worker.ts` (Hono) + Durable Objects: Record, Yjs, Canvas, Presence, Cron, Job rooms and the custom `RallyCommandRoom` (`src/server/rally-command-room.ts`), which serializes per-session commands so capacity/waitlist/score-revision rules hold under concurrency | Pure logic in `src/lib/*` (polls, recurrence, scoring, courts, geo) is host-independent and already unit-tested |
| Auth | `/api/auth/*` proxied to the DeepSpace auth worker; JWT issuer/public key in worker env; Google sign-in via platform | Nothing user-visible needs to change if Supabase Auth offers the same providers |
| Realtime | Records WebSocket, presence room, Yjs docs, canvas (courtboard) room with per-message RSVP re-checks (`worker.ts` `AppCanvasRoom`) | Courtboard marker rules in `src/lib/courtboard.ts` are pure |
| Actions | `POST /api/actions/:name` → `createRally`, `rallyCommand`, `scheduling`, `notifications`, profile actions (`src/actions/index.ts`) | Command payloads/validation in `src/lib/rally-actions.ts` etc. |
| Court discovery | `GET /api/courts/nearby`, `GET /api/geocode` (`src/server/court-discovery.ts`) proxying OpenStreetMap/Overpass | `src/lib/osm.ts`, `src/lib/courts.ts`, `src/lib/geo.ts` |
| Build | `vite.config.ts` loads `@cloudflare/vite-plugin`, `deepspaceBuild()` (injects `__DEEPSPACE_APP_ID__` from `wrangler.toml` into `src/constants.ts`), prerender plugin | React + Vite + generouted routing + prerender of public pages |
| Extras | AI agent/tools (`src/ai/*`), Google integration proxy (`src/integrations.ts`), cron/jobs scaffolding (`src/cron.ts`, `src/jobs.ts`), file proxy `/api/files/*` | Decide per feature below; none block the core RSVP product |

Consequence: this is **not** a redeploy-the-same-bundle job. The client data
layer and the command room must be re-implemented against Supabase; the UI,
pure logic, and tests largely carry over. Live authenticated multi-account
behaviour is still unverified on DeepSpace (app quota), so the new host must
not be described as validated until the gates below run there.

## Target architecture (free tiers)

```
Browser ── Vercel (static SPA + prerendered public pages, CDN, HTTPS)
             │  └─ Vercel Functions: /api/courts/* proxy, cron endpoint
             └── Supabase: Postgres (RLS) · Auth · Realtime · Edge Functions (optional)
```

- **Vercel Hobby** serves the Vite build. SPA fallback rewrite for client
  routes, real 404s for missing asset files (mirror the current
  `not_found_handling = "none"` reasoning in `wrangler.toml`). Hobby is
  personal/non-commercial use only; a commercial launch needs a paid plan —
  owner decision, not a code change.
- **Supabase Free** provides Postgres + Auth + Realtime. As of December 2026
  the free tier is roughly: 2 active projects, 500 MB database/project,
  50k monthly active users, 200 peak Realtime connections, 5 GB egress, no
  automatic backups, and **projects pause after about a week of low
  activity**. Verify on the official pricing pages at signup; limits change.
  The pause + no-backup points are the real constraints for a recruiter demo:
  keep the guest demo fully static (works even if Supabase is paused), and
  take manual `pg_dump` exports before any milestone.
- The guest demo stays backend-free forever: it is the always-up showcase,
  and it must never silently start reading real sessions.

## Data model sketch (Postgres)

Sketch only — not applied anywhere. Names are snake_case versions of the
current collections; `auth.users` is Supabase Auth's table.

```sql
create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) <= 40),
  bio text not null default '' check (char_length(bio) <= 280),
  formats jsonb not null default '[]',
  preferred_area text not null default '',
  self_reported_level text not null default 'Unrated',
  visibility text not null default 'public' check (visibility in ('public','members','private')),
  created_at timestamptz not null default now()
);

create table recurring_series (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id),
  template jsonb not null,
  start_starts_at timestamptz not null,
  interval_weeks int not null check (interval_weeks > 0),
  occurrence_count int not null check (occurrence_count > 0),
  generated_count int not null default 0,
  status text not null default 'active' check (status in ('active','cancelled')),
  created_at timestamptz not null default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id),
  series_id uuid references recurring_series(id),
  title text not null check (char_length(title) <= 72),
  court text not null, location text not null,
  court_place jsonb,
  starts_at timestamptz not null,
  duration_minutes int not null check (duration_minutes > 0),
  capacity int,               -- null = uncapped, as today
  target_players int not null,
  format text not null, level text not null,
  notes text not null default '' check (char_length(notes) <= 400),
  status text not null default 'open' check (status in ('open','cancelled')),
  schedule_revision int not null default 0,
  match_score text, pending_result jsonb,
  created_at timestamptz not null default now()
);

-- One row per (session, user); waitlist is a status, not a second table,
-- so promotion is a single-row update inside the RSVP transaction.
create table rsvps (
  session_id uuid not null references sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('going','maybe','waitlist')),
  queued_at timestamptz not null default now(),  -- waitlist order
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (session_id, user_id)
);
create index rsvps_session_status on rsvps (session_id, status, queued_at);

create table polls (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  host_id uuid not null references auth.users(id),
  options jsonb not null,
  status text not null default 'open'
    check (status in ('open','finalizing','finalized','cancelled')),
  base_starts_at timestamptz, prepared_starts_at timestamptz,
  prepared_revision int not null default 0,
  created_at timestamptz not null default now()
);
create table poll_votes (
  poll_id uuid not null references polls(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  option_id text not null,
  primary key (poll_id, user_id)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  type text not null, session_id uuid references sessions(id),
  title text not null, body text not null, link text not null default '',
  idempotency_key text not null unique,
  read_at timestamptz, created_at timestamptz not null default now()
);
create table notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{"results":true,"polls":true}'
);

create table match_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  format text not null check (format in ('singles','doubles')),
  won boolean not null, sets jsonb not null,
  result_revision int not null, finalized_at timestamptz not null,
  status text not null default 'final'
    check (status in ('final','pending','disputed','cancelled')),
  visibility text not null default 'public'
);
create table result_audits (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  kind text not null, detail text not null default '',
  result_revision int not null, created_at timestamptz not null default now()
);
-- player_stats: derive from match_results with a view/materialized view
-- instead of storing counters that can drift.

-- Session chat (replaces SDK channels/messages/reactions/read receipts;
-- add reactions/read_receipts tables only if the UI keeps those features):
create table messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  body text not null check (char_length(body) <= 2000),
  created_at timestamptz not null default now()
);
```

### Row Level Security sketch

RLS on every table; the anon key is public, so policies are the security
boundary. Direct client writes are allowed only where the rules are
row-local; anything capacity- or revision-sensitive goes through RPCs.

- `profiles`: select where `visibility = 'public'` or own row; insert/update
  own row only (`user_id = auth.uid()`).
- `sessions`: select for authenticated users (guests use `/demo`, not real
  rows); insert with `host_id = auth.uid()`; update/delete host only.
  Schedule edits must bump `schedule_revision` — enforce in an RPC or trigger,
  not by trusting the client.
- `rsvps`: select for authenticated users; **no direct insert/update/delete**
  — writes only via `rsvp_session` / `leave_session` RPCs below, so capacity
  can never be bypassed with a hand-crafted request.
- `polls`: select authenticated; insert host-of-session only. `poll_votes`:
  upsert own vote while the poll is `open` (policy checks poll status);
  tally computed by query/view, not stored.
- `notifications`: select/update (`read_at`) recipient only; insert only from
  RPCs/triggers (security definer), keyed by `idempotency_key`.
- `messages`: select/insert only if the user has an RSVP (`going`/`maybe`)
  or hosts the session — the same rule the courtboard re-checks today.
- `match_results`/`result_audits`: select per visibility; writes only via a
  `finalize_result` RPC that checks `result_revision` (optimistic
  concurrency, mirroring today's score-revision checks).

### RSVP / waitlist transactional design

Today `RallyCommandRoom` serializes commands per session in a Durable
Object. The Postgres equivalent is a row lock on the session inside one
transaction — same guarantee, no custom room:

```sql
create or replace function rsvp_session(p_session uuid, p_status text)
returns text  -- the status actually recorded: going | maybe | waitlist
language plpgsql security definer set search_path = public as $$
declare
  v_capacity int; v_going int; v_final text := p_status;
begin
  if auth.uid() is null then raise exception 'sign-in required'; end if;
  -- Serialize all RSVP changes for this session (the command-room lock).
  select capacity into v_capacity from sessions
   where id = p_session and status = 'open' for update;
  if not found then raise exception 'session not open'; end if;

  if p_status = 'going' and v_capacity is not null then
    select count(*) into v_going from rsvps
     where session_id = p_session and status = 'going'
       and user_id <> auth.uid();
    if v_going >= v_capacity then v_final := 'waitlist'; end if;
  end if;

  insert into rsvps (session_id, user_id, status)
  values (p_session, auth.uid(), v_final)
  on conflict (session_id, user_id) do update
    set status = excluded.status,
        queued_at = case when excluded.status = 'waitlist'
                          and rsvps.status <> 'waitlist'
                         then now() else rsvps.queued_at end,
        updated_at = now();
  return v_final;
end $$;
```

`leave_session` (and switching away from `going`) runs the mirror image in
the same transaction: lock the session row, delete/update the caller's RSVP,
then promote the earliest `waitlist` row (`order by queued_at, user_id`)
while spots remain, inserting a `waitlist_promoted` notification with a
deterministic idempotency key. Because promotion happens before commit, no
observer ever sees a free spot with a non-empty waitlist, and two concurrent
leaves cannot promote two people into one spot. The existing unit tests for
waitlist promotion and capacity (`src/server/pr22-waitlist-deep.test.ts`
etc.) are the spec; port them to RPC integration tests against a local
Supabase/Postgres before cutover.

### Auth

- Supabase Auth with Google OAuth (today's sign-in) and optionally email
  magic links — owner decision. Redirect URLs must include the Vercel
  production + preview origins and localhost for dev.
- Guests get `/demo` only. Do **not** enable anonymous sign-ins for real
  RSVPs without an abuse/rate-limit plan; the demo already covers the
  no-account showcase.
- A `profiles` row is created by a trigger on `auth.users` insert (or
  upserted on first sign-in), replacing the SDK `users` collection and
  `useUserLookup`.

### Realtime

- `postgres_changes` subscriptions filtered by `session_id` on `rsvps`,
  `sessions`, `poll_votes`, `messages`, `notifications` (recipient-filtered)
  replace the records WebSocket. RLS applies to realtime payloads.
- Presence: one Supabase Realtime presence channel per session replaces
  `PresenceRoom`.
- Courtboard: ephemeral marker moves fit Realtime **broadcast** with the
  same per-message authorization question as today (only confirmed players
  may move markers). Broadcast has no server-side per-message hook, so
  either accept client-enforced rules for a cosmetic board, persist markers
  in a `courtboard_markers` table guarded by RLS + the pure rules in
  `src/lib/courtboard.ts`, or drop the live board in v1. Owner decision;
  recommended: persisted table, it is small and testable.
- Yjs docs / AI chat: not core to hosting. Revisit only if a shipped feature
  still needs them; do not port speculatively.

### Server code that moves to Vercel Functions

- `/api/courts/nearby` + `/api/geocode`: port `src/server/court-discovery.ts`
  (Overpass/OSM proxy, caching headers, rate limiting). No secrets involved.
- Cron (recurring-series generation, reminders if added): Vercel Cron →
  function guarded by `CRON_SECRET`; Hobby cron granularity is daily, which
  is enough for series generation but not minute-level reminders.
- Google Calendar integration (`src/integrations.ts`, user-billed today):
  needs its own Google OAuth client + token storage decision. Defer unless
  the owner wants it in v1; calendar file export already works client-side.

## Environment variables

Names are fixed in `.env.example`. Browser: `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`, `VITE_SITE_ORIGIN`. Server-only (provider
dashboard, never `VITE_`-prefixed, never in git):
`SUPABASE_SERVICE_ROLE_KEY` (only if a function truly needs to bypass RLS —
prefer RPCs), `SUPABASE_DB_URL` (migrations), `CRON_SECRET`. The DeepSpace
identity in `wrangler.toml` stays untouched while the old host lives; the ES
edition's placeholder app ID is a separate decision and is not solved by
this migration.

## Phased deploy (old host stays canonical until gates pass)

0. **Done:** guest demo + this plan on the current host. No accounts, no data.
1. **Accounts + skeleton:** owner creates Vercel + Supabase projects (below);
   apply schema/RLS/RPC migrations to a fresh Supabase project; seed only
   fictional sample data; deploy the static build to a Vercel preview URL.
   Build changes needed first, behind a flag so DeepSpace builds keep
   working: make the Cloudflare/`deepspaceBuild` Vite plugins conditional,
   replace the `__DEEPSPACE_APP_ID__` define for the Vercel build, add the
   SPA-fallback rewrite config.
2. **Data-layer port:** implement the Supabase adapter behind the existing
   hook shapes (`useQuery`-style subscriptions, mutations → RPCs) on a
   branch; port waitlist/capacity/revision tests to RPC integration tests;
   run the public browser suite against the preview.
3. **Multi-account verification on the new host** (the gate that is still
   open on DeepSpace): two+ real test accounts — create session, fill it,
   waitlist, leave → promotion + notification, poll finalize, score
   confirm/dispute, chat permissions, courtboard permissions. Record
   evidence in the PR, not just "works".
4. **Cutover:** point the chosen domain at Vercel; keep the DeepSpace app
   deployed and untouched as rollback for an agreed window. No real user
   data is migrated unless the owner explicitly approves a migration plan
   (export, identity mapping, consent/privacy) — default is a fresh start
   with sample data only.
5. **Retire or keep:** only after the window, decide whether DeepSpace stays
   as archive/demo or is undeployed. Deleting anything is a separate,
   explicit owner decision.

### Rollback

- Before cutover: rollback = do nothing; the old host never stopped serving.
- After cutover: DNS back to the old host (or Vercel instant rollback to the
  previous deployment for a bad frontend release). Because no data migration
  is assumed, rollback loses only data created on the new host — say so in
  the cutover note, and export (`pg_dump`) before any rollback.
- Free-tier failure mode: a paused Supabase project makes signed-in features
  fail while `/`, `/privacy`, and `/demo` keep working. The UI must show a
  clear "service temporarily unavailable" state, never fake data.

## Verification gates (all required before calling the new host live)

- [ ] `npm run validate`, `npm run lint`, business-logic tests, `npm run build` green in CI on the migration branch.
- [ ] Public browser suite green against the Vercel preview, including `/demo`.
- [ ] RPC integration tests: capacity race (parallel RSVPs for the last spot), waitlist promotion order, leave-while-full, poll finalize revision check, result revision check.
- [ ] RLS tests: anon cannot read real sessions; non-host cannot edit; direct `rsvps` writes are rejected; non-participant cannot read chat.
- [ ] Two-account manual walkthrough recorded (host + player + waitlisted player).
- [ ] Guest demo verified backend-free (no network calls to Supabase/DeepSpace) with sample-data labelling intact.
- [ ] Rollback rehearsed once on the preview domain.

## Decisions and logins needed from the owner

Nothing below can be done by an agent without the owner's accounts; no
spending is required for the free tiers, but each signup is the owner's.

1. **Vercel account** (Hobby): sign up / log in, connect the GitHub repo
   `jbejaran-bit/rallycircle-deepspace`, choose the project name (decides the
   `*.vercel.app` URL). Confirm personal/non-commercial use fits Hobby.
2. **Supabase account + project**: sign up / log in, create the organization
   and project, choose project name, region (closest to expected users, e.g.
   US East for Pittsburgh), and set/store the database password in a
   password manager (never in chat or git). Note the 2-active-project free
   limit if other projects exist.
3. **Auth providers**: Google OAuth (needs a Google Cloud OAuth client owned
   by the owner) and/or email magic links; which email sending setup.
4. **Domain**: keep `*.vercel.app`, or attach a custom domain (registrar/DNS
   access needed; buying one is spending and needs explicit approval).
5. **Data migration yes/no**: default **no** — fresh start, sample data only.
   Migrating real DeepSpace records/users needs a separate approved plan.
6. **Feature scope for v1**: courtboard live board (persisted vs dropped),
   session chat, AI features, Google Calendar integration — keep, defer, or
   drop each.
7. **ES edition**: separate DeepSpace app identity is still placeholder-
   blocked; decide whether ES later becomes a second Supabase project/locale
   of the same deployment instead. Not part of this migration.
8. **Cutover window + rollback keeper**: when to switch DNS, how long the
   DeepSpace host stays as rollback, and who resumes a paused free Supabase
   project if it idles.

Once 1–3 exist, an agent can do phases 1–3 (schema, adapter, tests, preview
deploy) with the owner pasting only the public project URL + anon key into
Vercel's env settings; service-role keys and DB passwords stay in the
owner's hands.
