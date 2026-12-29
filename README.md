# KeyPalace

KeyPalace maps study material onto a 104-key keyboard. The cloud application uses Next.js App Router for the landing page, account pages, dashboard, protected routing and server APIs. Vite builds the existing React study screens under `dashboard/public/study`. Both share the same styles, navigation, Zustand state and API client.

## Start locally

Use Node.js 24, npm, a development PostgreSQL database and AWS Amplify Gen 3 Auth. Follow [the WSL and service setup guide](docs/setup.md) to create a local login, configure the auth endpoint and run migrations.

```sh
npm ci
cp .env.example dashboard/.env.local
# Set local configuration before starting the server.
npm run dev
```

Open [localhost](http://localhost:3000). The public pages work without credentials. Private routes require a verified Amplify session and a configured database. Rebuild the Vite study bundle with `npm run study` after editing study views. Use `npm run build` then `npm run preview` for the production server locally.

## Plans and payments

Free includes 10 rooms in total, one successful AI generation every rolling seven days, Recall Practice and cloud sync. Lifetime Premium removes those application limits and adds Quiz Mode, Spaced Repetition and Walkthrough. The initial one-time price is ₹299, with ₹499 as the standard price. Both plans require a personal provider key for AI. Razorpay is restricted to test mode. Read [the rollout and security checklist](docs/operations.md) before configuring services.

## Existing local data

Select **Settings → Review local palaces** on the same origin and in the same browser profile as your old workspace. Download a backup, check the signed-in email and select the palaces to copy. Imports are atomic, count towards the room limit and leave the originals untouched. For a different host or browser, use **Export all** on the old site and **Import from JSON** on the new one. Repeated imports create separate copies. Large selections should be split to fit the 4 MiB request limit.

The separate `npm run dev:vite` and `npm run build:vite` commands preserve the device-only edition for offline use, backup recovery and regression tests. It uses IndexedDB, has no account access and does not change cloud permissions. Deploy the Next.js application for the account experience.

## Start studying

1. Start in General Knowledge or create a palace for another subject. The device edition also includes editable sample palaces.
2. Select a key in Keyboard Trainer and save a title, subject, answer and optional study cues. Supported images include PNG, JPEG, GIF and WebP up to 2 MB.
3. Use the trainer to browse rooms. Walkthrough follows the physical layout, remembers your last position in each palace and can advance every five seconds.
4. Use Recall Practice to work through the whole palace, Quiz Mode to sample keys without replacement, or Spaced Repetition to study the keys that are due now.
5. Reveal each answer and rate your recall. Progress & Analytics shows totals across all palaces and a heatmap for the selected one.

Use **My Palaces** to create, rename, duplicate, select or delete a palace. Duplication starts a fresh review history. One palace must remain. Each room has its own subject, initially copied from the palace.

To build a palace from notes, open the [AI Palace Generator](readme/09-ai-generator.md) at `/generate`. Configure a model in Settings, generate 1–104 keys and review the preview before saving. Generation sends your study details to the provider you choose. Verify generated material before studying.

### Keyboard and touch

- On the dashboard or trainer, press an ordinary physical key to open its room. Modifier, function, lock and other browser-reserved keys can be selected on screen. The browser or operating system may intercept their physical events.
- Tab to the virtual keyboard, move focus with arrows and use Enter or Space to select. Escape closes a dialog or exits the expanded keyboard. Text inputs keep their normal behavior.
- Use Ctrl K or Command K to search across palaces outside forms and tests. Disable physical interaction in Settings to turn off the global key handlers.
- On small screens, swipe horizontally within the keyboard. Guided and practice views scroll to the highlighted key.

### Scheduling

A new room is ready for its first review immediately. A difficult starter formula is marked **Needs practice** and the other starter rooms begin as **Learning**. You can set a room’s initial mastery manually.

| Self-rating | Next interval | Mastery after rating |
| --- | --- | --- |
| Forgot | 10 minutes | Needs practice |
| Difficult | Previous interval × 1.2, minimum 1 hour | Learning |
| Remembered | Previous interval × 2, minimum 1 day | Mastered after 3 consecutive successes, otherwise Learning |

Intervals cap at 365 days. Forgot and Difficult reset consecutive successes. The scheduler prioritizes due lapses and difficult keys. Due today includes keys due later in the local day. Review now only includes keys whose review time has arrived. Mastered keys also appear in the appropriate time group. Accuracy counts Remembered ratings divided by all ratings. The streak counts consecutive local days with at least one review through today or yesterday.

## Data and backups

Cloud workspaces are stored in PostgreSQL by verified account ID. The app refreshes on returning to the tab and approximately every 30 seconds. Saves require a connection. Keep a copy of important data before deleting an account. The account export includes settings and billing history.

Version 1 JSON exports include room content, dates, metadata and review history. Imports validate the file before confirmation and create separate palaces with fresh IDs. Name collisions get a copy suffix. Reimporting the same history counts it again in analytics. Treat the JSON file as private study material. For a paper or PDF copy, select a palace in Settings and use **Print revision sheet**.

## Project structure

| Location | Responsibility |
| --- | --- |
| `src/App.tsx`, `src/pages/` | React routes, live workspace and page composition |
| `src/components/` | Navigation, dialogs, keyboard, room editor, heatmap, shared recall session and print view |
| `src/lib/ai/` | Model adapters, prompt construction, response validation and repair |
| `src/data/`, `src/types.ts` | Physical layout, default subjects, sample lessons and domain types |
| `src/utils/db.ts`, `src/store/` | Storage adapter, account sync and UI state |
| `src/utils/review.ts`, `src/utils/exportImport.ts` | Deterministic scheduling, statistics and versioned backup validation |
| `src/hooks/` | Keyboard events, clock, review groups, search and installation |
| `src/styles/`, `src/App.css`, `src/index.css` | Tailwind, theme tokens, responsive layouts and print rules |
| `vite.config.ts`, `public/` | Build tooling, manifest, app icons and service worker precaching |

The keyboard uses physical codes as unique addresses inside a palace. Coordinates and sizes are expressed in standard key units. The data layer keeps updates to a palace and its review history in one transaction. The server validates ownership and locks the account record before quota-sensitive writes.

See [the implementation record](docs/phases.md) for server modules, tests, service requirements and release gaps. Earlier files in readme/ describe the original device version.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:web
npm run test:browser
```

The web suite starts the built Next.js server. The browser regression suite starts an isolated Vite preview. Install Google Chrome or set `CHROME_PATH` to a compatible Chromium executable. Set `PDF_OUTPUT` to a writable PDF path to keep the print test output. See the [implementation record](readme/07-changelog.md) for phase outcomes and testing scope.
