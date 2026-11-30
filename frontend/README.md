# Frontend — Blue-Team Analyst Security Dashboard

A React + TypeScript single-page application providing the **Security Defense Console** for SOC analysts. Built with Vite, styled with Tailwind CSS, and featuring real-time WebSocket telemetry.

---

## Directory Structure

```
frontend/
├── src/
│   ├── main.tsx                 # React entry point
│   ├── App.tsx                  # Root component with tab navigation
│   ├── index.css                # Global styles & Tailwind imports
│   ├── api/
│   │   ├── client.ts            # Axios API client (all backend calls)
│   │   └── types.ts             # TypeScript interfaces for API responses
│   ├── components/
│   │   ├── Navbar.tsx           # Top navigation bar with status pills
│   │   └── Sidebar.tsx          # Left navigation sidebar
│   └── pages/
│       ├── DashboardPage.tsx    # Security overview with KPI cards
│       ├── AlertsPage.tsx       # Live security alerts feed
│       ├── IncidentDetailsPage.tsx # Incident investigation & XAI-DAG
│       ├── RulesPage.tsx        # Detection rule management
│       ├── TopologyPage.tsx     # Network topology visualization
│       └── LedgerPage.tsx       # Tamper-proof audit log viewer
├── package.json                 # Dependencies & scripts
├── vite.config.ts               # Vite dev server with API proxy
├── tailwind.config.js           # Custom SOC color palette
├── tsconfig.json                # TypeScript configuration
└── index.html                   # HTML shell
```

---

## Tech Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Framework | React 18 | Component-based UI |
| Language | TypeScript 5.7 | Type safety |
| Build Tool | Vite 6.1 | Fast HMR dev server |
| Styling | Tailwind CSS 3.4 | Utility-first CSS |
| Graph Rendering | @xyflow/react (React Flow) | XAI reasoning DAG visualization |
| HTTP Client | Axios | Backend API communication |
| Icons | Lucide React | Consistent icon set |
| Fonts | Inter + JetBrains Mono | UI text + monospace code |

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
npm install
npm run dev
# Dashboard available at http://localhost:5173
```

The Vite dev server proxies `/api` requests to `http://localhost:8000` and `/ws` to `ws://localhost:8000`.

---

## Custom Theme

The SOC-specific dark color palette in `tailwind.config.js`:

| Token | Color | Hex | Usage |
|-------|-------|-----|-------|
| `soc-bg` | Near-black | `#030712` | Page background |
| `soc-surface` | Dark slate | `#0f172a` | Card backgrounds |
| `soc-cyan` | Cyan | `#06b6d4` | Primary accent, active states |
| `soc-emerald` | Green | `#10b981` | Success, verified, benign |
| `soc-rose` | Red | `#f43f5e` | Critical, malicious, errors |
| `soc-amber` | Amber | `#f59e0b` | Warnings, suspicious |
| `soc-purple` | Purple | `#a855f7` | AI/LLM indicators |
