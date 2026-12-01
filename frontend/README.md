# Frontend — Project Website & Blue-Team Analyst Dashboard

A React + TypeScript single-page application with two parts:

- **Project website** (`/`): what SecureAgent-SOC is, how it works, the safeguards, results, the dashboard views, the red-team lab and how to run it.
- **Security Defense Console** (`/dashboard`): the analyst dashboard, built with Vite, styled with Tailwind CSS, with real-time WebSocket telemetry.

Both share one design system, adapted from [cysecprp.github.io](https://cysecprp.github.io/): ink and paper with a single accent (red in the unlockable red-team mode), Big Shoulders Display, Geist and Geist Mono, GSAP scroll animation, Lenis smooth scrolling, a WebGL dither canvas and an in-page terminal (`help`, `alerts`, `triage 1`, `ledger`, `attack s3`, ...). The dashboard pages keep their Tailwind classes; `tailwind.config.js` maps their palette, fonts and corners onto the same design.

Published on GitHub Pages: **https://cysecprp.github.io/SecureAgent-SOC/**

---

## Live backend or recorded demo

The dashboard talks to the API through `src/api/client.ts`. The data-source button in the top bar switches between:

| Mode              | Where the data comes from                                                                                                                                                                                                                                           | Default on                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| **Live backend**  | Any SecureAgent-SOC API: `/api/v1` on the same server (Vite proxy, Codespaces, production Caddy) or a full URL such as a public codespace port `https://<name>-8000.app.github.dev`. An optional API key is sent as `X-API-Key` (and `?api_key=` on the WebSocket). | `npm run dev`, Docker image |
| **Recorded demo** | `public/demo/snapshot.json`: real API answers for ten synthetic alerts, recorded by `backend/scripts/export_demo_data.py` and replayed by `src/api/demo.ts`.                                                                                                        | GitHub Pages build          |

The backend must allow the website's origin in `ALLOWED_ORIGINS` (the default includes `https://cysecprp.github.io`). The API key is kept in memory only, never in browser storage, so it is entered again after a reload.

### Refresh the demo data

When an endpoint the dashboard uses changes, record new demo data from a running backend and commit it:

```bash
make up && make dev            # services and API (LLM_PROVIDER=mock keeps it deterministic)
make demo-data                 # writes frontend/public/demo/snapshot.json
```

The `Demo data from the live API` job in CI does the same on every push to `main` and uploads the file as the `demo-snapshot` artifact.

---

## Directory Structure

```
frontend/
├── public/
│   ├── demo/snapshot.json       # Recorded API answers for demo mode
│   ├── images/workflow.png      # Workflow diagram
│   └── favicon.svg
├── src/
│   ├── main.tsx                 # React entry point, style order
│   ├── App.tsx                  # Routes: / (website), /dashboard/* (console), shared cursor and terminal
│   ├── index.css                # Tailwind, the dashboard's accent variables and typography
│   ├── styles/global.css        # Design tokens, viewport frame, CRT lines, reveals
│   ├── site/                    # HomePage, NotFoundPage and all website text (content.ts)
│   ├── sections/                # Website sections: Hero, Marquee, About, Stack, Safeguards, Results, Dashboard, Lab, Run
│   ├── console/                 # Dashboard shell: ConsoleApp, header, index, data-source dialog
│   ├── lib/                     # Router, GSAP + Lenis setup, boot screen, flags, magnify, scramble, stores
│   ├── api/
│   │   ├── client.ts            # Axios API client (all backend calls)
│   │   ├── connection.ts        # Live/demo mode, API address and key
│   │   ├── demo.ts              # Demo-mode adapter that replays snapshot.json
│   │   ├── websocket.ts         # Live event feed
│   │   └── types.ts             # TypeScript interfaces for API responses
│   ├── components/
│   │   ├── layout/              # Header, Footer, Preloader, Cursor, scroll progress, toasts
│   │   ├── ui/                  # Button, Chip, Counter, SplitText, ScrambleText, MagnifyText, ...
│   │   ├── visuals/             # Dither shader (WebGL worker), globe, ridges, packet burst, dashboard covers
│   │   ├── terminal/            # The in-page terminal and its commands
│   │   └── ...                  # Dashboard widgets: MetricCard, EvidenceDAG, CritiqueDebate, AutonomyGateBar
│   └── pages/
│       ├── DashboardPage.tsx    # Security overview with KPI cards
│       ├── AlertsPage.tsx       # Live security alerts feed
│       ├── IncidentDetailsPage.tsx # Incident investigation & XAI-DAG
│       ├── RulesPage.tsx        # Detection rule management
│       ├── TopologyPage.tsx     # Network topology visualization
│       └── LedgerPage.tsx       # Tamper-proof audit log viewer
├── Dockerfile                   # Production image: the built site served by Caddy
├── package.json                 # Dependencies & scripts
├── vite.config.ts               # Base path, API proxy, font preloads, GitHub Pages route copies
├── tailwind.config.js           # Dashboard palette, fonts and square corners from the site design
├── tsconfig.json                # TypeScript configuration
└── index.html                   # HTML shell
```

---

## Tech Stack

| Component       | Technology                                                                    | Purpose                             |
| --------------- | ----------------------------------------------------------------------------- | ----------------------------------- |
| Framework       | React 18                                                                      | Component-based UI                  |
| Language        | TypeScript 5.7                                                                | Type safety                         |
| Build Tool      | Vite 6.1                                                                      | Fast HMR dev server                 |
| Styling         | CSS Modules + Tailwind CSS 3.4                                                | Website sections; dashboard pages   |
| Motion          | GSAP 3 (ScrollTrigger), Lenis                                                 | Scroll animation, smooth scrolling  |
| Graphics        | WebGL (worker), Canvas 2D, d3-geo                                             | Dither shader, ridges, dotted globe |
| Graph Rendering | @xyflow/react (React Flow)                                                    | XAI reasoning DAG visualization     |
| HTTP Client     | Axios                                                                         | Backend API communication           |
| Icons           | Lucide React + inline SVG                                                     | Dashboard and website icons         |
| Fonts           | Big Shoulders Display, Geist, Geist Mono, Unbounded (Fontsource, self-hosted) | Display, text, labels, wordmark     |

---

## Pages

### 🏠 Dashboard (`DashboardPage.tsx`)

- **KPI Cards** — Active alerts, mean triage time, containment rate, auto-close rate
- **Alert severity distribution** breakdown
- **System health indicators** — Backend, Redis, Qdrant, OPA, LLM status
- Quick navigation to alerts feed

### 🔔 Alerts (`AlertsPage.tsx`)

- **Real-time alert feed** with 5-second auto-refresh
- **Source filter tabs** — All Feeds, Host Logs, Network Traffic, Email, Auth Logs
- **Search** by IP address, hostname, alert ID
- **Triage button** — Triggers full multi-agent swarm analysis
- Color-coded severity badges and taint score indicators

### 🔍 Investigation (`IncidentDetailsPage.tsx`)

- **XAI Reasoning DAG** — Interactive React Flow graph showing evidence → claim → critique → verdict chain
- **Evidence panel** — All collected evidence nodes with tool provenance
- **Agent debate transcript** — Full critique/rebuttal history
- **Analyst feedback** — CONFIRM or OVERRIDE verdict with comments
- **Auto-rule generation** — One-click Sigma/Suricata/YARA rule synthesis from incident IoCs

### 📜 Rules (`RulesPage.tsx`)

- **Generated rules list** with syntax highlighting
- **Backtest results** — True/false positive counts, coverage scores
- **Deploy workflow** — Push validated rules to Sigma/Suricata/YARA engines

### 🗺️ Topology (`TopologyPage.tsx`)

- **Network topology visualization** — Hosts, subnets, firewall rules
- **Path validation tool** — Test attack paths between any two hosts
- Displays N1 SSE validation results

### 🔐 Ledger (`LedgerPage.tsx`)

- **Evidence ledger viewer** — Signed entries with hash chain
- **Chain verification** — One-click full integrity verification
- Shows Ed25519 signatures, SHA-256 hashes, entry timestamps

---

## Development

```bash
cd frontend
npm ci
npm run dev
# Website at http://localhost:5173, dashboard at http://localhost:5173/dashboard
```

The Vite dev server proxies `/api` (HTTP and WebSocket) to `http://localhost:8000` and `/ws` to `ws://localhost:8000`.

### GitHub Pages build

`.github/workflows/pages.yml` builds with `VITE_BASE=/SecureAgent-SOC/` and `VITE_DEFAULT_MODE=demo` and publishes `dist/`. The build also writes `404.html` (a copy of `index.html`) so links such as `/SecureAgent-SOC/dashboard/alerts` open directly.

```bash
VITE_BASE=/SecureAgent-SOC/ VITE_DEFAULT_MODE=demo npm run build && npx vite preview --base /SecureAgent-SOC/
```

---

## Custom Theme

The SOC-specific dark color palette in `tailwind.config.js`:

| Token         | Color      | Hex       | Usage                         |
| ------------- | ---------- | --------- | ----------------------------- |
| `soc-bg`      | Near-black | `#030712` | Page background               |
| `soc-surface` | Dark slate | `#0f172a` | Card backgrounds              |
| `soc-cyan`    | Cyan       | `#06b6d4` | Primary accent, active states |
| `soc-emerald` | Green      | `#10b981` | Success, verified, benign     |
| `soc-rose`    | Red        | `#f43f5e` | Critical, malicious, errors   |
| `soc-amber`   | Amber      | `#f59e0b` | Warnings, suspicious          |
| `soc-purple`  | Purple     | `#a855f7` | AI/LLM indicators             |
