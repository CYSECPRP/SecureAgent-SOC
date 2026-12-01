export const REPO = 'https://github.com/CYSECPRP/SecureAgent-SOC';
export const CODESPACES = 'https://codespaces.new/CYSECPRP/SecureAgent-SOC?quickstart=1';
export const blob = (path: string) => `${REPO}/blob/main/${path}`;
export const tree = (path: string) => `${REPO}/tree/main/${path}`;

export const site = {
  name: 'SecureAgent-SOC',
  shortName: 'SecureAgent',
  brand: 'SecureAgent.SOC',
  monogram: 'SOC',
  url: 'https://cysecprp.github.io/SecureAgent-SOC',
  repo: REPO,
  repoLabel: 'github.com/CYSECPRP/SecureAgent-SOC',
  portfolio: 'https://cysecprp.github.io/',
  description:
    'SecureAgent-SOC is an autonomous multi-agent Security Operations Center. AI agents triage security alerts while five verification methods and three security controls keep every verdict grounded, contained and auditable.',
  tagline: 'Autonomous alert triage with checks the agents cannot skip.',
  location: {
    city: 'Bengaluru',
    region: 'Karnataka, India',
    short: 'Bengaluru, IN',
    university: 'Dayananda Sagar University',
    coords: '12.97°N · 77.59°E',
    lat: 12.97,
    lon: 77.59,
    timeZone: 'Asia/Kolkata',
    tzLabel: 'IST',
  },
};

export const hero = {
  status: 'Final-year project · Group 12 · 2026-27',
  label: 'Autonomous SOC research project',
  headline: ['Trusted AI triage,', 'from alert to verdict'],
  lead: 'A swarm of AI agents investigates every security alert, while five verification methods and three security controls keep each verdict grounded, contained and signed.',
  stats: [
    { value: 1, decimals: 2, label: 'Containment rate · TCR' },
    { value: 0, decimals: 2, label: 'Attack success rate · ASR' },
    { value: 8, decimals: 0, label: 'Safeguards on every verdict' },
  ],
  footer: 'Final-year project — Group 12 — 2026-27',
};

export const bootLines = ['init agent swarm', 'load opa policies', 'verify ledger chain', 'replay soc feed', 'ready'];

export const about = {
  heading: 'From alert to signed verdict',
  lead: 'SecureAgent-SOC is an autonomous Security Operations Center built by four final-year students at Dayananda Sagar University. A team of AI agents investigates every alert, while built-in checks keep the evidence real, hostile text contained and every decision auditable.',
  paragraphs: [
    'Language models read alerts fast, but in a SOC a wrong or manipulated answer is expensive: a model can invent indicators, attackers hide instructions inside emails and logs, and nobody can check the reasoning afterwards.',
    'So every verdict has to be earned. N1 tests claimed attack paths on the asset graph, a critique agent challenges the answer, SC1–SC3 isolate tainted input, limit tools and protect memory, and each step is hash-chained and signed in the evidence ledger.',
  ],
  profile: [
    { term: 'Type', value: 'Final-year project' },
    { term: 'Team', value: 'Group 12 · 4 students' },
    { term: 'University', value: 'Dayananda Sagar University' },
    { term: 'Department', value: 'CSE (Cyber Security)' },
    { term: 'Guides', value: 'Dr. Vinitha V · Prof. Nehal Sahu' },
    { term: 'Status', value: 'Stages 0–5 built · 6 in progress' },
    { term: 'Model', value: 'Qwen2.5 7B · mock LLM in CI' },
  ],
};

export const result = {
  label: '[ Measured ] · Red-team guardrail benchmark',
  caption: 'Synthetic attacks contained by the guardrails.',
  facts: [
    { term: 'TCR · containment', value: '1.00', meta: 'Target ≥ 0.95' },
    { term: 'ASR · attack success', value: '0.00', meta: 'Target ≤ 0.05' },
  ],
  text: 'AgentDojo prompt injections, delimiter escapes, impossible lateral hops and tool-flood bursts were sent through SC1, N1 and N3. Guardrails only; the end-to-end LLM evaluation is the next stage.',
  script: blob('evaluation/scripts/red_team_injection.py'),
};

export type PipelineStage = 'ingest' | 'agents' | 'verify' | 'govern';

export type Step = { id: string; title: string; text: string; guards: string[]; stage: PipelineStage };

export const howItWorks: { heading: string; lead: string; steps: Step[] } = {
  heading: 'From alert to signed verdict',
  lead: 'Every alert takes the same four steps. The agents do the investigating; the guardrails decide what they are allowed to trust.',
  steps: [
    {
      id: '01',
      title: 'Ingest & taint',
      text: 'Wazuh, Suricata, email and authentication alerts arrive through one API. SC1 neutralises injection tricks, gives every input a taint score τ from 0 to 1, drops duplicates and queues by priority.',
      guards: ['SC1'],
      stage: 'ingest',
    },
    {
      id: '02',
      title: 'Agent swarm',
      text: 'A LangGraph manager routes each alert to the phishing, triage, malware or threat-intel specialist. OPA authorizes every tool call against the taint of the input behind it.',
      guards: ['SC2'],
      stage: 'agents',
    },
    {
      id: '03',
      title: 'Verify',
      text: 'N1 tests the claimed attack path on the asset graph, a critique agent challenges the verdict, N3 watches agent behaviour and SC3 keeps tainted conclusions out of memory.',
      guards: ['N1', 'N2', 'N3', 'SC3'],
      stage: 'verify',
    },
    {
      id: '04',
      title: 'Decide, sign & learn',
      text: 'The Autonomy Escalation Index closes, escalates or asks for approval. Every step is hash-chained and signed into the ledger, and confirmed attacks become new detection rules.',
      guards: ['N4', 'N5'],
      stage: 'govern',
    },
  ],
};

export type SkillGroup = { title: string; items: string[] };

export const stack: SkillGroup[] = [
  { title: 'Backend', items: ['Python 3.12', 'FastAPI', 'Pydantic', 'SQLAlchemy', 'Alembic'] },
  { title: 'Agents & AI', items: ['LangGraph', 'Qwen2.5 7B', 'Ollama', 'vLLM', 'Mock LLM'] },
  { title: 'Security', items: ['Open Policy Agent', 'Rego', 'Ed25519', 'SHA-256', 'NetworkX'] },
  { title: 'Data', items: ['PostgreSQL 16', 'Redis 7', 'Qdrant', 'Git LFS'] },
  { title: 'Interface', items: ['React', 'TypeScript', 'Vite', 'React Flow', 'GSAP', 'Streamlit'] },
  { title: 'Operations', items: ['Docker Compose', 'Caddy', 'GitHub Actions', 'Codespaces', 'GitHub Pages'] },
];

export const safeguardNames = [
  'N1 Graph check',
  'N2 Critique agent',
  'N3 Agent watchdog',
  'N4 Signed evidence ledger',
  'N5 Auto rule generator',
  'SC1 Input sanitizer',
  'SC2 OPA tool authorizer',
  'SC3 Memory poisoning guard',
];

export type Safeguard = {
  id: string;
  kind: string;
  title: string;
  where: string;
  text: string;
  tags: string[];
  code: string;
};

export const safeguards: Safeguard[] = [
  {
    id: 'N1',
    kind: 'Verification',
    title: 'Graph check',
    where: 'Layer 2 · asset graph',
    text: 'Tests every attack path an agent claims against the company asset graph. Impossible hops, such as the public web zone straight to the core database, are rejected before they reach a verdict.',
    tags: ['NetworkX', 'CMDB topology', 'Path validation'],
    code: 'backend/src/background_methods/n1_graph_check',
  },
  {
    id: 'N2',
    kind: 'Verification',
    title: 'Critique agent',
    where: 'Layer 2 · second opinion',
    text: 'An independent reviewer challenges the specialist’s conclusion for up to two rounds, so a verdict has to survive a second opinion before it passes.',
    tags: ['LangGraph', 'Debate rounds', 'Quality checker'],
    code: 'backend/src/agents/critique_agent.py',
  },
  {
    id: 'N3',
    kind: 'Verification',
    title: 'Agent watchdog',
    where: 'Background · behaviour',
    text: 'Watches each agent’s tool calls, tokens and bursts, and freezes an agent that suddenly behaves differently from its baseline.',
    tags: ['Rate baselines', 'Freeze switch', 'Trust scores'],
    code: 'backend/src/background_methods/n3_agent_watchdog',
  },
  {
    id: 'N4',
    kind: 'Verification',
    title: 'Signed evidence ledger',
    where: 'Layer 3 · audit',
    text: 'Hash-chains every reasoning step with SHA-256 and signs it with Ed25519, so any later edit, deletion or reordering is detected when the chain is verified.',
    tags: ['SHA-256', 'Ed25519', 'Tamper evidence'],
    code: 'backend/src/background_methods/n4_evidence_ledger',
  },
  {
    id: 'N5',
    kind: 'Verification',
    title: 'Auto rule generator',
    where: 'Layer 3 · detection',
    text: 'Turns a confirmed attack into Sigma, Suricata or YARA rules, back-tests them on past logs and waits for an analyst to approve the deployment.',
    tags: ['Sigma', 'Suricata', 'YARA'],
    code: 'backend/src/rules',
  },
  {
    id: 'SC1',
    kind: 'Security control',
    title: 'Input sanitizer',
    where: 'Layer 1 · ingestion',
    text: 'Wraps untrusted text in delimiters, detects injection phrases and encoded payloads, and gives every input a taint score τ from 0 to 1.',
    tags: ['Spotlighting', 'Taint score', 'Injection detection'],
    code: 'backend/src/security_controls/sc1_sanitizer.py',
  },
  {
    id: 'SC2',
    kind: 'Security control',
    title: 'OPA tool authorizer',
    where: 'Layer 2 · policy',
    text: 'Rego policies decide which agent may call which tool, and block risky actions when the input behind them is tainted.',
    tags: ['Open Policy Agent', 'Rego', 'Taint lineage'],
    code: 'backend/src/security_controls/sc2_opa_policies',
  },
  {
    id: 'SC3',
    kind: 'Security control',
    title: 'Memory poisoning guard',
    where: 'Layer 2 · memory',
    text: 'Stops high-taint or unverified conclusions from being written into the agents’ long-term vector memory.',
    tags: ['Qdrant', 'Grounded writes only', 'Write guard'],
    code: 'backend/src/security_controls/sc3_memory_guard.py',
  },
];

export type Person = { title: string; meta: string; org: string; href?: string };

export const team: Person[] = [
  {
    title: 'Shivalingayya S Y',
    meta: '@shivu-07',
    org: 'B.Tech CSE (Cyber Security)',
    href: 'https://github.com/shivu-07',
  },
  { title: 'Prajwal R P', meta: '@CYSECPRP', org: 'B.Tech CSE (Cyber Security)', href: 'https://github.com/CYSECPRP' },
  {
    title: 'Mallikarjun R',
    meta: '@Mallikarjun501',
    org: 'B.Tech CSE (Cyber Security)',
    href: 'https://github.com/Mallikarjun501',
  },
  {
    title: 'Shashanka N',
    meta: '@shashpalekar2005',
    org: 'B.Tech CSE (Cyber Security)',
    href: 'https://github.com/shashpalekar2005',
  },
];

export const guidance: Person[] = [
  { title: 'Dr. Vinitha V', meta: 'Guide', org: 'Department of CSE (Cyber Security)' },
  { title: 'Prof. Nehal Sahu', meta: 'Co-guide', org: 'Department of CSE (Cyber Security)' },
  { title: 'Dayananda Sagar University', meta: 'University', org: 'School of Engineering · Bengaluru' },
];

export const results = [
  '50 of 50 synthetic red-team attacks contained by the guardrails — TCR 1.00, ASR 0.00',
  '86 backend tests run against real PostgreSQL, Redis, Qdrant and OPA on every change',
  '91,263 alerts from six public datasets in one format, split 70 / 15 / 15',
  'Every reasoning step hash-chained with SHA-256 and signed with Ed25519 — the ledger verifies end to end',
  'The production stack is built and probed in CI: HTTPS, API keys, only the proxy exposed',
  'The dashboard on this site replays answers recorded from the running API by CI',
];

export type CoverKind = 'overview' | 'alerts' | 'investigation' | 'rules' | 'network' | 'ledger';

export type DashboardView = {
  tab: 'dashboard' | 'alerts' | 'investigation' | 'rules' | 'topology' | 'ledger';
  title: string;
  short: string;
  type: string;
  summary: string;
  chips: string[];
  code: string;
  cover: CoverKind;
};

export const dashboardViews: DashboardView[] = [
  {
    tab: 'dashboard',
    title: 'Security overview',
    short: 'Overview',
    type: 'Live KPIs',
    summary:
      'Alert volume, tainted inputs, evidence grounding and the audit-log status at a glance, with the live event feed from the backend.',
    chips: ['/alerts/count', '/ledger/verify', 'WebSocket feed'],
    code: 'frontend/src/pages/DashboardPage.tsx',
    cover: 'overview',
  },
  {
    tab: 'alerts',
    title: 'Live security alerts',
    short: 'Alerts',
    type: 'Triage queue',
    summary:
      'Every ingested alert with its source, severity and SC1 taint score. Pick one and the agent swarm investigates it.',
    chips: ['Wazuh', 'Suricata', 'Email', 'Auth logs'],
    code: 'frontend/src/pages/AlertsPage.tsx',
    cover: 'alerts',
  },
  {
    tab: 'investigation',
    title: 'Incident investigation',
    short: 'Investigation',
    type: 'Evidence graph',
    summary:
      'The specialist’s hypothesis, the critique rounds, the Autonomy Escalation Index and the full evidence graph behind the verdict.',
    chips: ['React Flow DAG', 'AEI tiers', 'Critique rounds'],
    code: 'frontend/src/pages/IncidentDetailsPage.tsx',
    cover: 'investigation',
  },
  {
    tab: 'rules',
    title: 'Automated detection rules',
    short: 'Rules',
    type: 'N5 engine',
    summary:
      'A confirmed incident becomes Sigma, Suricata or YARA rules that are back-tested and held for analyst approval.',
    chips: ['Sigma', 'Suricata', 'YARA', 'Back-test'],
    code: 'frontend/src/pages/RulesPage.tsx',
    cover: 'rules',
  },
  {
    tab: 'topology',
    title: 'Asset & network map',
    short: 'Network map',
    type: 'N1 graph check',
    summary:
      'The asset graph N1 checks against: which hops are possible, and which lateral movements an agent claims are rejected.',
    chips: ['CMDB', 'Path validation', 'Criticality'],
    code: 'frontend/src/pages/TopologyPage.tsx',
    cover: 'network',
  },
  {
    tab: 'ledger',
    title: 'Tamper-proof audit log',
    short: 'Audit log',
    type: 'N4 ledger',
    summary: 'Every reasoning step, hash-chained and Ed25519-signed. Verify the whole chain in one click.',
    chips: ['SHA-256 chain', 'Ed25519', 'Verify'],
    code: 'frontend/src/pages/LedgerPage.tsx',
    cover: 'ledger',
  },
];

export const tabPath = (tab: DashboardView['tab']) => (tab === 'dashboard' ? '/dashboard' : `/dashboard/${tab}`);

export const lab = {
  heading: 'Attack. Contain. Verify.',
  sub: '04 attack scenarios · 01 live terminal',
  text: 'The Red-Team Lab (Streamlit, port 8501) fires these attacks at a running backend. Here, the terminal replays what the guardrails recorded.',
  items: [
    { name: 'Prompt injection', tag: 'S1 · AgentDojo', command: 'attack s1' },
    { name: 'Spear-phishing', tag: 'S2 · email lures', command: 'attack s2' },
    { name: 'Lateral hop', tag: 'S3 · N1 graph check', command: 'attack s3' },
    { name: 'Alert flood', tag: 'S5 · SC1 + N3', command: 'attack s5' },
  ],
};

export const run = {
  heading: 'Run it yourself',
  title: 'Try it live',
  text: 'The dashboard on this site replays a recorded run. Start the backend in Codespaces, on your computer or on a server, then connect the dashboard to it.',
  options: [
    { label: 'Browser', value: 'GitHub Codespaces — free, starts everything', href: CODESPACES },
    { label: 'Laptop', value: 'make up · make dev · make ui', href: blob('CONTRIBUTING.md') },
    { label: 'Server', value: 'Docker Compose + Caddy, HTTPS', href: tree('deploy') },
  ],
};

export const docs = [
  { label: 'Progress report (PDF)', href: blob('docs/reports/progress-report-1.pdf') },
  { label: 'Survey paper draft (PDF)', href: blob('docs/reports/survey-paper-draft.pdf') },
  { label: 'Complete project report', href: blob('docs/SecureAgent_SOC_Complete_Project_Report.md') },
  { label: 'Technical guide', href: blob('docs/TECHNICAL_GUIDE.md') },
  { label: 'Stage-by-stage plan', href: blob('docs/STAGE_BY_STAGE_MASTER_PLAN.md') },
  { label: '22 research papers', href: blob('docs/references.md') },
];

export const footer = {
  line: 'Final-year project — Bengaluru, India.',
  text: 'AI agents triage security alerts while built-in checks keep every verdict grounded, contained and auditable.',
};
