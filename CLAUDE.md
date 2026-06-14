# CLAUDE.md

Guidance for Claude Code (and other AI agents) working in this repository.

## What this is

**KinCare** — a mobile-first React SPA for kinship/foster carers to keep one portable
record per child (care logs, meds, health, court dates, case notes, life story, network,
carer wellbeing). It is a **Base44 app**: the backend (data + auth) is a hosted Base44
service consumed via `@base44/sdk`. There is no local backend in this repo.

## Stack & tooling

- React 18 + React Router 6, **Vite 6**, Tailwind 3, shadcn/ui (Radix), lucide-react.
- Data via `@base44/sdk` entities + `@tanstack/react-query`. Auth via `src/lib/AuthContext.jsx`.
- **Package manager: npm** (commit `package-lock.json`). Node 20+.
- This is a **JavaScript** project (`.jsx`), not TypeScript. Only `src/utils/index.ts` is TS.

## Commands

```bash
npm install            # deps
npm run dev            # dev server (Vite, HMR)  → http://localhost:5173
npm run build          # production build → dist/
npm run preview        # serve the build
npm run lint           # eslint (errors only); npm run lint:fix to autofix
npm run typecheck      # tsc -p jsconfig.json (TS files only — see note below)
npm run test           # vitest run  (npm run test:watch / test:coverage)
```

Before declaring work done, run **build + lint + typecheck + test** and confirm all are green.

## Conventions & gotchas

- **Path alias:** `@/` → `src/` (configured in `jsconfig.json`, `vite.config.js`, `vitest.config.js`).
- **ESLint scope:** only lints `src/components/**` and `src/pages/**`. `src/lib/**` and
  `src/components/ui/**` are intentionally ignored. The active rule that bites most is
  `unused-imports/no-unused-imports` (an unused lucide icon import fails lint).
- **Typecheck scope:** `jsconfig.json` sets `checkJs: false`, so `tsc` only checks real
  `.ts`/`.tsx` files. Do **not** flip `checkJs` back on — the untyped shadcn `forwardRef`
  `.jsx` components produce hundreds of false "property does not exist" errors. Add real
  typing as `.ts`/`.tsx` if you want type coverage.
- **shadcn/ui components** (`src/components/ui/`) are generated; avoid hand-editing them.
- **Env:** browser vars must be `VITE_`-prefixed. `src/lib/app-params.js` resolves them from
  URL query params first (how the Base44 Builder injects them), then `import.meta.env`,
  with localStorage persistence. `VITE_BASE44_APP_BASE_URL` is required for any API call to work.
- **Tests** live beside code as `*.test.{js,jsx,ts}`, run under jsdom via `vitest.config.js`
  (which deliberately omits the Base44 Vite plugin). Prefer testing pure helpers and
  presentational components; don't hit the Base44 backend in tests.
- **Data model** lives in `base44/entities/*.jsonc` (21 entities). Read these to understand
  fields before touching a screen. Entity access in code: `base44.entities.<Name>.list()/.filter()/...`.

## Base44 integration (important)

- This repo is **bi-directionally synced** with the Base44 Builder; pushed changes appear there.
- `package.json` dependencies are largely Base44's standard set — several (e.g. `three`,
  `react-leaflet`, `jspdf`, `html2canvas`, `canvas-confetti`) are **currently unused** in `src`.
  Be cautious removing platform-managed deps; the Builder may re-add them on its next sync.
- `react-quill` was removed during cleanup (unused + abandoned + vulnerable). If the Builder
  needs a rich-text editor again, prefer a maintained one (e.g. TipTap) over react-quill.

## Always

- Make the env-driven config stay env-driven; never hardcode the backend URL or any secret.
- Keep `.env*` out of git (`.gitignore` allows only `.env.example`).
- This app handles **sensitive data about children** (health, court, identifying info) —
  hold a high bar on input handling, logging, and access checks.
