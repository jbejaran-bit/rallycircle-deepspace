# RallyCircle España — independent edition

This branch is a separate checkout, not intended to merge into the US app. It retains the same product and backend schema, with 22 Spanish city shortcuts, Spanish landing/navigation and court-discovery copy, kilometre display and Spanish date formatting. Some protected flows, errors, privacy text, and legacy tests remain English and need localization/QA before launch. Search centres are not tennis venues; actual court data is obtained from OpenStreetMap on demand. No players, sessions, bookings or venue availability are invented.

## Release gate

Do not deploy either edition while the original release remains blocked. The Spain wrangler config intentionally uses a placeholder app ID. Create a genuinely new app on the DeepSpace account using its supported app-creation workflow, use the assigned immutable app ID (never the US ID), confirm the chosen subdomain is available, and verify the Spain authentication, data scope, storage, migrations, invite URLs, and empty initial session state. The package deploy script rejects the placeholder and the original ID; do not bypass it using the raw CLI. Review current DeepSpace documentation before provisioning. No production URL exists yet.

Before launch: run type checking, unit tests, lint, build and browser regressions; adapt English-only assertions to this edition; verify court searches in Cádiz, Madrid, Barcelona, and the Canary Islands using live data; verify session creation, RSVP, chat, time zones, and privacy/consent. Never copy production user or session data. Keep the USA branch and production deployment untouched.
