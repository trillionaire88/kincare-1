# KinCare

KinCare is a mobile-first web app that helps kinship and foster carers keep a single, portable record for each child in their care — daily care logs, medications and health appointments, court dates and case notes, the child's life story and memory box, the surrounding care network, and the carer's own wellbeing. The guiding idea: *every child in care deserves a record that travels with them.*

It is a [Base44](https://base44.com) application — a React single-page app whose data and authentication are provided by a hosted Base44 backend.

## Tech stack

- **Frontend:** React 18, React Router 6, [Vite](https://vitejs.dev) 6
- **UI:** Tailwind CSS 3 + [shadcn/ui](https://ui.shadcn.com) (Radix primitives), lucide-react icons
- **Data/state:** `@base44/sdk` (entities + auth), `@tanstack/react-query`
- **Tooling:** ESLint 9 (flat config), TypeScript (typecheck only), Vitest + Testing Library
- **Package manager:** npm (a `package-lock.json` is committed)

## Prerequisites

- **Node.js 20+** and npm 10+
- A **Base44 backend** for this app (its App ID and base URL — see [Environment variables](#environment-variables))

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
#   then edit .env.local and set VITE_BASE44_APP_BASE_URL (see below)

# 3. Run the dev server (http://localhost:5173)
npm run dev
```

> The app boots without a valid backend URL, but every data/auth call will fail
> until `VITE_BASE44_APP_BASE_URL` points at a real Base44 backend.

## Environment variables

Vite only exposes variables prefixed with `VITE_` to the browser. Copy `.env.example` to `.env.local` and fill these in:

| Variable | Required | What it is / where to get it |
| --- | --- | --- |
| `VITE_BASE44_APP_ID` | Yes | The Base44 application ID (a public identifier, not a secret). Pre-filled with `69dafcd0dae7e5b59a277880` — the same ID committed in `base44/.app.jsonc`. Find it in the Base44 dashboard → your app → Settings. |
| `VITE_BASE44_APP_BASE_URL` | Yes | The Base44 backend URL the app talks to, e.g. `https://kincare-xxxxxxxx.base44.app`. Find it in the Base44 dashboard → your app (the published app URL). Without it, API calls fail. |
| `VITE_BASE44_FUNCTIONS_VERSION` | No | Pins a specific deployed functions version. Leave blank for latest. |
| `BASE44_LEGACY_SDK_IMPORTS` | No | Build-time only (not `VITE_`-prefixed). Set to `true` only if the code still uses legacy `@/entities` / `@/integrations` import paths. |

These can also be supplied at runtime as URL query params (`?app_id=…&app_base_url=…`), which is how the Base44 Builder injects them; `.env.local` is for standalone local dev.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run lint` | ESLint (`--quiet`, errors only) |
| `npm run lint:fix` | ESLint with autofix |
| `npm run typecheck` | `tsc` type-check of the TypeScript sources |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:coverage` | Vitest with a V8 coverage report |

## Project structure

```
.
├── base44/                 # Base44 app + entity schemas (.jsonc) — the data model
│   ├── .app.jsonc          #   the Base44 app id
│   ├── config.jsonc        #   install/build/serve commands used by the platform
│   └── entities/           #   21 entities: Child, Medication, CourtDate, ...
├── src/
│   ├── api/base44Client.js # configured Base44 SDK client
│   ├── lib/                # AuthContext, query client, app-params, utils (not linted)
│   ├── components/
│   │   ├── ui/             # shadcn/ui primitives (generated; not linted/typechecked)
│   │   ├── home/           # Home-screen widgets (ChildSelector, AlertsUpcoming, ...)
│   │   └── *.jsx           # shared components (Layout, AddChildDialog, disclaimers)
│   ├── pages/              # routed screens (Home, Care, CourtCase, Network, Settings, ...)
│   ├── utils/index.ts      # createPageUrl helper
│   ├── test/setup.js       # Vitest/Testing-Library setup
│   ├── App.jsx             # router + providers
│   └── main.jsx            # entry point
├── index.html
├── vite.config.js          # Vite + @base44/vite-plugin
└── vitest.config.js        # test config (jsdom; no Base44 plugin)
```

The app shell is a fixed header plus a bottom tab bar (`Home · Life Story · Care · Court & Case · Network`) with a Settings screen — a phone-sized PWA layout.

## Testing

Tests live next to the code as `*.test.{js,jsx,ts}` and run under Vitest with a jsdom environment. The current suite covers the pure helpers (`createPageUrl`, `cn`) and the presentational/business-logic components (`ChildSelector` name/selection behaviour, `AlertsUpcoming` date-window and low-stock alerting).

```bash
npm run test
```

## Deploying / Base44

This repo is linked to the Base44 Builder: changes pushed to the repo are reflected in the Builder, and you publish from [Base44.com](https://base44.com). See the [Base44 GitHub docs](https://docs.base44.com/Integrations/Using-GitHub).

---

© 2026 Every Voice Proprietary Limited (ABN 86 768 265 615)
