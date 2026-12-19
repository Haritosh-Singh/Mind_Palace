# KeyPalace landing page

## Run and verify

Use Node.js 24 or newer. Run `npm ci` and `npm run dev` from the repository root. Open the local URL printed by Next.js. For the exported site run `npm run build` followed by `npm run preview`.

The Next.js export at `/` and the standalone Vite app share `src/pages/Home.tsx`. Dashboard links go to `/dashboard` in Next and `?page=` in standalone Vite. The study app still lives under `/study/`. Legacy bookmarks are forwarded from the landing page.

Run `npm run lint`, `npm test`, `npm run test:browser` and `npm run build`. Both build commands run TypeScript. Browser tests use Chrome by default. Set `CHROME_PATH` to a local Chromium executable to use another installation.

## Keyboard and motion

- `KeyVisuals.tsx` renders the existing 104-key geometry from `src/data/keyLayout.ts`. The hero uses native buttons and a single tab stop. The story uses the same geometry without interactive controls. On phones the interactive boards show the 26 letters to keep touch targets usable.
- `Keyboard3D.tsx` uses CSS perspective and spring-driven pointer tilt. The line to the concept follows the selected key. `demo.ts` listens for physical keys only while the demonstration is visible. It leaves form controls, editing and browser shortcuts alone.
- `ScrollStory.tsx` uses native scrolling. A CSS sticky viewport sits inside a track of 3.4 viewport heights (340vh), shortened to 255svh on phones. Motion measures the track from top alignment to bottom alignment with `useScroll`. A damped `useSpring` smooths the value. `useTransform` maps it to camera position, key dimming, the formula, the SVG parabola and the final highlights. The heading changes at 20% intervals. The keyboard is memoized and the continuous values update outside React renders.
- The landing page follows the device’s motion preference until a visitor chooses **Play animated demo**, **Enable animations** or **Pause animations**. The choice is stored under `keypalace-landing-motion` in this browser and only affects the landing page. With storage blocked, the switch works until the page reloads.
- Paused animations and short windows show a static version of all five steps. A text version is also available to screen readers during the animation.
- `Sections.tsx` connects the hands-on steps, the memory route and dashboard. The two lazy-loaded WebP captures show the actual dark dashboard in a clean browser profile with starter Mathematics data. To refresh them, capture `/dashboard` at 1376 × 964 and 440 × 790 CSS pixels with a device scale factor of 1.5. The preview never reads personal study data.
- `Features.tsx` shows how the AI Palace Generator maps physics notes to keys. **Open generator** takes visitors to `/generate`. The example uses fixed data and makes no AI requests. The interactive heatmap below has symbols, a legend, keyboard navigation and live text. Landing demonstrations do not save rooms or change review schedules.

## Sources and licensing

The existing Maguire and Dresler references in `src/data/methodOfLoci.ts` cover spatial memory and mnemonic training. They do not test KeyPalace.

The page uses the existing Framer Motion and Lucide dependencies, custom CSS and inline SVG. The three locally served Fontsource families are Space Grotesk, Geist and IBM Plex Mono. The SIL Open Font License 1.1 and copyright notices are in `src/components/landing/fonts.css`. No React Bits components, smooth-scroll libraries, paid services or third-party screenshots are used.
