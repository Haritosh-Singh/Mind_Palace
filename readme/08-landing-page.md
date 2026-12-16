# KeyPalace landing page

- `src/pages/Home.tsx` is shared by the public Next export at `/` and the standalone Vite entry. Open dashboard leads to `/dashboard` in the export and `#/` in standalone Vite. The existing React Router study views and offline home stay available under `/study/`.
- `src/components/landing/Keyboard3D.tsx` uses the existing 104-key geometry in `src/data/keyLayout.ts`. CSS keycaps and transforms avoid a WebGL bundle. Real key presses use `event.code` without cancelling browser shortcuts. The examples and heatmap are illustrative, not personal progress.
- The Method of Loci copy and study links live in `src/data/methodOfLoci.ts`. The cited studies concern spatial memory and mnemonic training, not a trial of KeyPalace.
- Inter and JetBrains Mono are served locally. The landing page scopes its dark palette separately from dashboard preferences. Small screens show flat letter keys. Reduced motion removes floating, tilt, transitions, reveals and key sequencing, leaving the first four keys highlighted.
