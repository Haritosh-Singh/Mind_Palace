# KeyPalace

KeyPalace is an offline-first study app for computer-based exams. Associate concepts with positions on a full-size 104-key keyboard and use those positions as memory cues.

## Run locally

Use Node.js 24 and npm. From the project root, run the following commands.

```sh
npm ci
npm run dev
```

For a production build with offline caching, run the following commands.

```sh
npm run build
npm run preview
```

Open the local URL printed by Vite. To deploy, serve `dist/` at the root of an HTTPS origin. The app uses hash routes. The service worker registers in production builds. Visit once online and check **Settings → Use KeyPalace offline** for cache readiness. Install from Settings when offered, or use the browser’s install or Add to Home Screen menu. After an update, close all open KeyPalace tabs and reopen the app.

## Start studying

1. Select a subject from the dashboard. Mathematics has 18 editable examples and Physics has three. The remaining six palaces start empty. All review histories start empty.
2. Press a letter or click a key. Try **Q** in Mathematics, then add a room to an unused key. Save a title, subject, answer and optional study cues. Images can be PNG, JPEG, GIF or WebP up to 2 MB.
3. Use the trainer to browse rooms. Walkthrough follows the physical layout, remembers your last position in each palace and can advance every five seconds.
4. Use Recall Practice to work through the whole palace, Quiz Mode to sample keys without replacement, or Spaced Repetition to study the keys that are due now.
5. Reveal each answer and rate your recall. Progress & Analytics shows totals across all palaces and a heatmap for the selected one.

Use **My Palaces** to create, rename, duplicate, select or delete a palace. Duplication starts a fresh review history. One palace must remain. Each room has its own subject, initially copied from the palace.

To build a palace from notes, open the [AI Palace Generator](readme/09-ai-generator.md) at `/generate`. Configure a model in Settings, generate 1–104 keys and review the preview before saving. Generation sends your study details to the provider you choose. Saved palaces work offline.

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

Dexie stores content, images and review events in IndexedDB. Zustand stores device preferences, active palace and walkthrough positions in local storage. There is no account, backend or automatic sync. Data belongs to this browser profile and origin, including the port. Clearing site data removes the local copy. Use **Settings → Export all** before clearing storage, changing devices or moving between development and preview URLs.

Version 1 JSON exports include room content, dates, metadata and review history. Imports validate the file before confirmation and create separate palaces with fresh IDs. Name collisions get a copy suffix. Reimporting the same history counts it again in analytics. Treat the JSON file as private study material. For a paper or PDF copy, select a palace in Settings and use **Print revision sheet**.

## Project structure

| Location | Responsibility |
| --- | --- |
| `src/App.tsx`, `src/pages/` | React routes, live workspace and page composition |
| `src/components/` | Navigation, dialogs, keyboard, room editor, heatmap, shared recall session and print view |
| `src/lib/ai/` | Model adapters, prompt construction, response validation and repair |
| `src/data/`, `src/types.ts` | Physical layout, default subjects, sample lessons and domain types |
| `src/utils/db.ts`, `src/store/` | Transactional IndexedDB writes and lightweight UI state |
| `src/utils/review.ts`, `src/utils/exportImport.ts` | Deterministic scheduling, statistics and versioned backup validation |
| `src/hooks/` | Keyboard events, clock, review groups, search and installation |
| `src/styles/`, `src/App.css`, `src/index.css` | Tailwind, theme tokens, responsive layouts and print rules |
| `vite.config.ts`, `public/` | Build tooling, manifest, app icons and service worker precaching |

The keyboard uses physical codes as unique addresses inside a palace. Coordinates and sizes are expressed in standard key units. The data layer keeps updates to a palace and its review history in one transaction. A future sync adapter can use the palace and room IDs and timestamps at this boundary.

## Verification

```sh
npm run lint
npm test
npm run test:browser
```

The browser suite builds the production app, starts a temporary loopback preview server and uses isolated Chrome contexts. Install Google Chrome or set `CHROME_PATH` to a compatible Chromium executable. Set `PDF_OUTPUT` to a writable PDF path to keep the print test output. See the [implementation record](readme/07-changelog.md) for phase outcomes and testing scope.
