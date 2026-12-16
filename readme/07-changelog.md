# KeyPalace implementation record

## 1. Project analysis

The repository contained a React 19, TypeScript and Vite starter. The keyboard, room, store, utility and page files were empty. The initial `npm run build` passed. The plan was to establish reliable physical key addresses and local storage, implement room editing, then add study modes and reporting.

## 2. Architecture

Added the domain types in `src/types.ts`, defined the full keyboard geometry in `src/data/keyLayout.ts`, and built a transactional storage layer in `src/utils/db.ts`. The physical code is unique within each palace. Each room embeds its review events so a rating and the resulting mastery change are committed together. `src/store/palaceStore.ts` separates persisted preferences from temporary UI state. TypeScript compiled and a code count found 104 distinct addresses. The next step was to connect them to the UI.

## 3. Core development

Built the responsive application shell, dashboard, keycaps, room editor, palace manager and trainer in `src/App.tsx`, `src/components/` and `src/pages/`. Added local fonts, editable lessons, theming and the palace illustration. Chrome opened every key and verified saving, editing, refreshing, subject isolation and palace management. The remaining work was to add study sessions and review feedback.

## 4. Learning features

Added the shared session in `src/components/Quiz/`, the scheduling rules in `src/utils/review.ts`, and the Recall, QuizPage, Reviews and Walkthrough pages. Tested random sampling without replacement, hidden answers, all three ratings, accuracy, due queues, pause, automatic advance and resume. Distinguished the Pause key from the walkthrough control. The next step was reporting and data portability.

## 5. Advanced features

Connected physical input, search, activity charts and the heatmap. Added JSON backup validation and fresh-ID imports in `src/utils/exportImport.ts` and `src/utils/db.ts`. Added print rendering, installation controls and the generated manifest and service worker in `src/components/PrintSheet.tsx`, `src/pages/Settings.tsx`, `src/hooks/useInstallation.ts` and `vite.config.ts`. Inspected an A4 PDF containing the full keyboard and associated study notes. The next step was production regression testing.

## 6. Verification

Added repeatable Node tests in `tests/unit.test.mjs` and Chrome tests in `tests/browser.test.mjs`. The suites cover layout geometry, scheduler boundaries, JSON validation, physical focus and shortcuts, image persistence, every virtual key, study and palace workflows, print output, mobile navigation, offline editing and mastery changes. The production service worker claims its first client after activation. Settings waits for browser control before reporting offline readiness.

Chrome viewport checks cover 320, 390, 768, 1024 and 1280 pixels. Manual visual checks included a 1440-pixel desktop layout. Hardware-specific overrides, browser installation prompts and real-device printing still depend on the student’s device. These checks used local Chrome, simulated input and PDF output.
