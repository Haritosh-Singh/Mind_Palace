# KeyPalace feature branch implementation record

The branch starts at `60c4b08` on `landing-page-redesign`. The cloud application is intended for integration testing. The [setup guide](setup.md) lists all environment variables and [operations](operations.md) describes approval gates and external checks.

## 1. Repository audit

The repository combines Next.js 16 in `dashboard/` with React and TypeScript study screens in `src/`. Vite emits the study document. The previous export architecture served files without an authenticated API. Dexie persisted palaces, Zustand kept preferences and the AI key was previously saved in local storage. Reviewed dashboard instructions, Next.js guides, package scripts, tests and the existing documentation. Kept the separate study bundle and shared navigation. No new dependencies or service settings were needed for the audit.

## 2. Authentication

`dashboard/components/AuthForm.tsx`, `auth-client.ts`, `SessionReturn.tsx`, `dashboard/server/auth.ts`, `dashboard/proxy.ts` and `dashboard/app/[page]/page.tsx` implement managed signup, verification, recovery, Google, cookie sessions and redirects. Added Gen 3 backend and auth JS clients. SDK tests exercise the real client with simulated transport. Browser tests cover validation, sessionless access and redirects. Configure AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, APP_ORIGIN and the Google client configuration. Actual mail delivery, Google callbacks, expiry across devices and admin deletion require an environment test.

## 3. Data and migration

`database/`, `dashboard/server/db.ts`, `account.ts`, `workspace.ts` and `dashboard/app/api/[...path]/route.ts` provide authenticated study storage and export. Added pg, PostgreSQL typings, AWS Secrets Manager and PGlite for tests. RLS, account isolation, progress persistence, copy limits and profile changes passed locally. The migration requires a database owner, a separate runtime login and DATABASE_URL or KEYPALACE_SECRET_ARN. Migration from the device is opt-in. The account can import copies without overwriting the local originals.

## 4. Permissions and study progress

`src/services/`, `src/hooks/useWorkspace.ts`, `useStudySession.ts`, `PremiumGuard.tsx`, `dashboard/server/access.ts` and `ai.ts` centralize access, saves, refresh, room limits and AI reservations. No provider key is stored in the account. Free users retain recall and editing. The database tests cover room capacity, deletion, RLS, Premium mode progress and the rolling AI window. The CI PostgreSQL service adds true multi-connection race tests. Provider responses were simulated locally. Multi-device edits use the last accepted write. Active quiz queues and walkthrough positions are saved, but unsaved room edits and AI previews are transient.

## 5. Pricing, settings and billing

`src/components/Usage.tsx`, `UpgradeModal.tsx`, `AccountSettings.tsx`, `src/pages/Billing.tsx` and the public pricing and policy pages reuse the dashboard theme. Responsive and locked-mode browser checks passed with isolated account fixtures. Prices come from PostgreSQL. When the database is unavailable the public page labels the initial prices as indicative and checkout is unavailable. Supply SUPPORT_EMAIL and reviewed policies before launch. No additional UI dependency is required.

## 6. Razorpay

`dashboard/server/payments.ts` uses built-in fetch and Node crypto for test orders, signatures, captured-payment checks, reconciliation, receipts, event deduplication and revocation. Tests use local PostgreSQL and simulated provider responses. No money moved. Supply the test key ID, key secret and webhook secret from the setup guide. Verify the provider-hosted widget, capture settings, webhook delivery, disputes and refund behavior in a real test account.

## 7. Verification and hardening

`dashboard/next.config.mjs`, server validation and the request handler add security headers, same-origin checks, account limits, parameterized queries and fixed error messages. Tests include the original 15 device browser scenarios, three web scenarios and 20 unit/SDK/database cases. ESLint, TypeScript and the production build passed locally. npm audit reported zero vulnerabilities after scoped Better Auth and Workbox dependency overrides. The CI-only multi-connection PostgreSQL job and external services remain to be verified. Validate configured CSP, credential isolation, pending-order handling, support procedures and concurrent edits before release.

## 8. Deployment preparation

`amplify.jsonc`, `.github/workflows/verify.yml`, `.env.example`, `ops/monitoring.yml` and `dashboard/server/monitoring.ts` prepare an Amplify Gen 3 preview and optional monitoring. Added the official Next adapter and Sentry Node SDK. The local adapter generated the compute bundle, middleware and hosting manifest. No AWS or production resources were created. Confirm runtime roles, secret access, support details, alerts, backups, GitHub branch integration and rollback in preview. SENTRY_DSN is optional. The current implementation sends the complete workspace on refresh, so validate large accounts with images against hosting response limits before launch.
