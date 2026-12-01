# Frontend — Project Website & Blue-Team Analyst Dashboard

A React + TypeScript single-page application with two parts:

- **Project website** (`/`): what SecureAgent-SOC is, how it works, the safeguards, results, the dashboard views, the red-team lab and how to run it.
- **Security Defense Console** (`/dashboard`): the analyst dashboard, built with Vite, styled with Tailwind CSS, with real-time WebSocket telemetry.

Both share one minimal design system: black and grey surfaces, white text, Geist and Geist Mono, and colour only where it means something (muted red for critical, amber for high). Motion comes from GSAP (scroll reveals, a pinned "How it works" walkthrough, counters), Lenis smooth scrolling and three.js:

- **Hero:** the agent swarm in 3D. Five specialist agents (Triage, Phishing, Malware, Threat intel, Critic) orbit the SOC core; clean alerts are triaged to a verdict, tainted ones stop at the input shield.
- **Dashboard:** the same core reacts to the event feed, KPI cards count up and draw their charts, the network map is an interactive 3D view of the subnets, and the audit log checks its hash chain block by block.

The in-page terminal stays (`help`, `alerts`, `triage 1`, `ledger`, `attack s3`, ...). Animations are skipped when the system asks for reduced motion; without WebGL the hero shows a still drawing of the swarm and the network map is left out. The dashboard pages keep their Tailwind classes; `tailwind.config.js` maps their palette and fonts onto the same design.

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
│   ├── index.css                # Tailwind, the dashboard's accent variables, typography and dashboard motion
│   ├── styles/global.css        # Design tokens, layout, reveals
│   ├── site/                    # HomePage, NotFoundPage and all website text (content.ts)
│   ├── sections/                # Website sections: Hero, HowItWorks, Safeguards, Results, Dashboard, Run
│   ├── console/                 # Dashboard shell: ConsoleApp, header, nav, data-source dialog
│   │   └── fx/                  # Dashboard motion: counters, sparklines, demo replay, typed text, hash-chain check
│   ├── lib/                     # Router, GSAP + Lenis setup, boot screen, scramble, stores
│   ├── api/
│   │   ├── client.ts            # Axios API client (all backend calls)
│   │   ├── connection.ts        # Live/demo mode, API address and key
│   │   ├── demo.ts              # Demo-mode adapter that replays snapshot.json
│   │   ├── websocket.ts         # Live event feed
│   │   └── types.ts             # TypeScript interfaces for API responses
│   ├── components/
│   │   ├── layout/              # Header, Footer, Preloader, Cursor, scroll progress, floating controls
│   │   ├── ui/                  # Button, Chip, Counter, SplitText, ScrambleText, ...
│   │   ├── visuals/             # agent-core/ (3D hero), network-map/ (3D network map), pipeline, dashboard cover
│   │   ├── terminal/            # The in-page terminal and its commands
│   │   └── ...                  # Dashboard widgets: EvidenceDAG, CritiqueDebate, AutonomyGateBar
│   └── pages/
│       ├── DashboardPage.tsx    # Overview: 3D agent core, animated KPI cards, recent events, activity feed
│       ├── AlertsPage.tsx       # Live security alerts feed
│       ├── IncidentDetailsPage.tsx # Incident investigation & XAI-DAG
│       ├── RulesPage.tsx        # Detection rule management
│       ├── TopologyPage.tsx     # 3D network map and attack path checker
│       └── LedgerPage.tsx       # Tamper-proof audit log viewer
├── Dockerfile                   # Production image: the built site served by Caddy
├── package.json                 # Dependencies & scripts
├── vite.config.ts               # Base path, API proxy, font preloads, GitHub Pages route copies
├── tailwind.config.js           # Dashboard palette and fonts from the site design
├── tsconfig.json                # TypeScript configuration
└── index.html                   # HTML shell
```

---

## Tech Stack

| Component       | Technology                                  | Purpose                                   |
| --------------- | ------------------------------------------- | ----------------------------------------- |
| Framework       | React 18                                    | Component-based UI                        |
| Language        | TypeScript 7.0                              | Type safety                               |
| Build Tool      | Vite 8                                      | Fast HMR dev server                       |
| Styling         | CSS Modules + Tailwind CSS 3.4              | Website sections; dashboard pages         |
| Motion          | GSAP 3 (ScrollTrigger), Lenis               | Scroll animation, counters, smooth scroll |
| 3D              | three.js (WebGL)                            | Agent swarm hero, 3D network map          |
| Graph Rendering | @xyflow/react (React Flow)                  | XAI reasoning DAG visualization           |
| HTTP Client     | Axios                                       | Backend API communication                 |
| Icons           | Lucide React + inline SVG                   | Dashboard and website icons               |
| Fonts           | Geist, Geist Mono (Fontsource, self-hosted) | Text and headings; labels, data and code  |

---

## Pages

### 🏠 Dashboard (`DashboardPage.tsx`)

- **Live agent core** — The 3D agent swarm from the website, reacting to each incoming event
- **KPI cards** — Monitored security events, untrusted inputs isolated, evidence grounding and signed audit records, with counters and small charts that animate in
- **Recent security events** with severity and risk (τ) bars
- **Activity feed** — The live WebSocket feed, or a replay of the recorded run in demo mode
- **System health** in the top bar — Database, queues, memory and audit log status

### 🔔 Alerts (`AlertsPage.tsx`)

- **Real-time alert feed** with 5-second auto-refresh
- **Source filter tabs** — All Feeds, Host Logs, Network Traffic, Email, Auth Logs
- **Search** by IP address, hostname, alert ID
- **Triage button** — Triggers full multi-agent swarm analysis
- Color-coded severity badges and taint score indicators

### 🔍 Investigation (`IncidentDetailsPage.tsx`)

- **XAI Reasoning DAG** — Interactive React Flow graph showing evidence → claim → critique → verdict chain; nodes appear in order
- **Evidence panel** — All collected evidence nodes with tool provenance
- **Agent debate transcript** — Full critique/rebuttal history
- **Analyst feedback** — CONFIRM or OVERRIDE verdict with comments
- **Auto-rule generation** — One-click Sigma/Suricata/YARA rule synthesis from incident IoCs

### 📜 Rules (`RulesPage.tsx`)

- **Generated rules list** with syntax highlighting; a newly generated rule types out
- **Backtest results** — True/false positive counts, coverage scores
- **Deploy workflow** — Push validated rules to Sigma/Suricata/YARA engines

### 🗺️ Topology (`TopologyPage.tsx`)

- **3D network map** — Subnets as platforms and hosts sized by criticality; drag to turn it, click a host to pick it
- **Path validation tool** — Test attack paths between any two hosts; the map animates the verified route or shows where the connection is blocked
- **Recorded paths** — One-click examples in demo mode
- Displays N1 SSE validation results

### 🔐 Ledger (`LedgerPage.tsx`)

- **Evidence ledger viewer** — Signed entries with hash chain
- **Chain verification** — One-click full integrity verification
- **Hash chain** — Checks in the browser, block by block, that every entry stores the hash of the one before it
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

`tailwind.config.js` maps the dashboard's Tailwind colour names onto the grey and black design:

| Tailwind colour   | Becomes                                                | Usage                               |
| ----------------- | ------------------------------------------------------ | ----------------------------------- |
| `slate`, `purple` | Neutral greys, `#fafafa` to `#0a0a0a`                  | Surfaces, borders, text             |
| `cyan`, `emerald` | Bright greys up to white (`--accent-*` in `index.css`) | Highlights, active states, verified |
| `rose`            | Muted red, `#e5636a` at 400                            | Critical, malicious, errors         |
| `amber`           | Muted amber, `#d6a24a` at 400                          | High, suspicious, needs review      |
