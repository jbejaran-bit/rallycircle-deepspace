# RallyCircle

RallyCircle helps tennis players find a court, organize a rally, and play a match. Hosts share one link for RSVPs, waitlists, chat, Courtboard, and scoring.

I built RallyCircle to answer the question that gets lost in group chats: do we have enough players to play? In a doubles rally, the attendance panel shows **Doubles ready!** when it counts four distinct confirmed players.

[Walkthrough](docs/reviewer-demo.md) · [Collaboration tests](tests/rally-collab.spec.ts)

Court search uses OpenStreetMap. The signed-in multi-user workflow still needs live validation with authorized test accounts.

![RallyCircle landing page on desktop, captured from the running app](docs/screenshots/landing-desktop.jpg)

## Experience the core workflow

Follow the [60-second reviewer demo](docs/reviewer-demo.md) to discover a court, create a doubles rally, watch the fourth confirmation, and score a point. The four-account live walkthrough requires an approved disposable DeepSpace app and four test accounts; a shorter two-account path is also documented. At this review SHA, live authenticated workflows remain unverified because registering a disposable app returned `app_quota_exceeded`. The signed-out landing and sign-in gate can be explored locally. The `/demo` page is a no-account guest demo with clearly labelled sample data and a local-only RSVP/waitlist simulation; nothing there is saved or sent. Independent Vercel + Supabase hosting is designed but not deployed — see [docs/HOSTING.md](docs/HOSTING.md) for the coupling map, schema/RLS sketch, transactional RSVP design, and the owner logins/decisions still needed.

## How it works

- React and Vite render the app. A Hono router on Cloudflare Workers handles HTTP, and DeepSpace supplies OAuth, record subscriptions, messaging, and presence.
- Attendance commands use verified identity and serialize writes per rally. Capacity counts distinct players, and a freed seat goes to the next eligible player in the waitlist. The attendance panel derives readiness from the same RSVP subscription that feeds the roster.
- Match scores use revisions to detect stale writes. Player statistics count confirmed results and exclude disputed or pending results.
- Court search combines OpenStreetMap discovery with curated venues. [OpenStreetMap attribution](https://www.openstreetmap.org/copyright)

## Run the public checks

Use Node 24 and npm 11.6 or newer.

```sh
npm ci
npm run validate
npm run lint
node --experimental-strip-types --test tests/*.test.mjs
```

For a first-time deploy, sign in to DeepSpace and confirm the account with `npx deepspace auth whoami`. Run `npx deepspace app init` to register the app and write its app ID into `wrangler.toml`. Set the GitHub origin before deploying so DeepSpace records GitHub as the source. Commit and push the registered configuration. Keep `.dev.vars`, CLI login state and test credentials out of Git.

```sh
npm run build
npx playwright install chromium
npm run test:public
```

For a signed-out preview, run `npm exec -- vite --host 127.0.0.1` and open the local URL it prints. For authenticated verification, use the [release checklist](docs/final-release-checklist.md) and the [official DeepSpace testing guide](https://docs.deep.space/guides/testing). Keep CLI state, local variables, and account files out of Git.

The public browser suite and local command tests cover different layers. Live multi-account behavior remains a release gate. The [review notes](docs/reviewer-demo.md#verification) record the evidence and its limits.

## Submission status and evidence

The [release evidence and submission handoff](docs/submission-handoff.md) records the pinned candidate SHA, automated checks, known limitations, integration inventory and outstanding owner actions. This repository uses DeepSpace authentication, synced records, messaging, presence and command-room primitives; it does **not** currently call a named DeepSpace catalog provider endpoint. The original private assignment must be checked before claiming any catalog integration-count requirement is met.
