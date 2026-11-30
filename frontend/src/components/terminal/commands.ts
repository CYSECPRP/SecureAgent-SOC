import {
  checkConnection,
  getAlerts,
  getCachedTriage,
  getHealth,
  validateSSEPath,
  verifyLedger,
} from '../../api/client';
import { describeBackend, getConnection, normalizeApiBase, setConnection } from '../../api/connection';
import { loadSnapshot } from '../../api/demo';
import type { Alert } from '../../api/types';
import { captureFlag, FLAG_CODES, FLAG_HINTS, FLAG_IDS, getFlags, setMode, submitFlag } from '../../lib/flags';
import { pad } from '../../lib/format';
import { formatLocalDate } from '../../lib/time';
import {
  about,
  CODESPACES,
  dashboardViews,
  docs,
  focusAreas,
  guidance,
  lab,
  result,
  run,
  safeguards,
  site,
  stack,
  tabPath,
  team,
  type DashboardView,
} from '../../site/content';

export type LineKind = 'input' | 'output' | 'muted' | 'accent' | 'error';
export type TerminalLine = { kind: LineKind; text: string; href?: string };
export type CommandContext = {
  navigate: (to: string) => void;
  close: () => void;
  history: readonly string[];
};
export type CommandResult = { lines: TerminalLine[]; clear?: boolean };

const out = (text: string): TerminalLine => ({ kind: 'output', text });
const muted = (text: string): TerminalLine => ({ kind: 'muted', text });
const accent = (text: string): TerminalLine => ({ kind: 'accent', text });
const error = (text: string): TerminalLine => ({ kind: 'error', text });
const link = (text: string, href: string): TerminalLine => ({ kind: 'output', text, href });

const COMMANDS = [
  'help',
  'whoami',
  'about',
  'team',
  'stack',
  'layers',
  'safeguards',
  'status',
  'alerts',
  'triage',
  'investigate',
  'ledger',
  'lab',
  'attack',
  'open',
  'connect',
  'demo',
  'docs',
  'repo',
  'run',
  'ls',
  'cat',
  'flags',
  'submit',
  'theme',
  'history',
  'date',
  'echo',
  'clear',
  'sudo',
  'exit',
];
const FILES = ['readme.txt', 'team.txt', 'stack.txt', 'safeguards/'];
const SCENARIOS = ['s1', 's2', 's3', 's5'];

const VIEW_NAMES: Record<string, DashboardView['tab']> = {
  overview: 'dashboard',
  dashboard: 'dashboard',
  alerts: 'alerts',
  investigation: 'investigation',
  rules: 'rules',
  network: 'topology',
  topology: 'topology',
  ledger: 'ledger',
  audit: 'ledger',
};
const VIEW_COMPLETIONS = ['overview', 'alerts', 'investigation', 'rules', 'network', 'ledger'];

const HELP: [string, string][] = [
  ['whoami', 'who you are on this shell'],
  ['about, layers', 'what SecureAgent-SOC is and how it works'],
  ['team, stack', 'group 12, guides and technology'],
  ['safeguards', 'N1–N5 methods and SC1–SC3 controls'],
  ['status', 'data source and backend health'],
  ['alerts', 'list alerts from the data source'],
  ['triage <n>, investigate <n>', 'verdict for alert n, or open its graph'],
  ['ledger', 'verify the signed audit log'],
  ['lab, attack <s1|s2|s3|s5>', 'red-team scenarios and what was caught'],
  ['open <view>', 'open a dashboard view'],
  ['connect <url> [key], demo', 'switch the data source'],
  ['docs, repo, run', 'reports, code and how to run it'],
  ['ls, cat <file>', 'explore the file system'],
  ['flags, submit <flag>', 'capture-the-flag progress'],
  ['theme <green|red>', 'switch the accent (red is earned)'],
  ['history, date, echo, clear, exit', 'the usual'],
];

const yesNo = (value: boolean | undefined) => (value ? 'ok' : 'FAILED');
const short = (text: string, length = 150) => (text.length > length ? `${text.slice(0, length - 1)}…` : text);

const apiError = (caught: unknown) => {
  const response = (caught as { response?: { status?: number; data?: { detail?: unknown } } })?.response;
  if (response?.status === 404) {
    return error(typeof response.data?.detail === 'string' ? response.data.detail : 'not found');
  }
  if (response?.status === 401) return error('the backend wants an API key — connect <url> <key>');
  return error(`backend unreachable (${describeBackend(getConnection())}) — type 'demo' for recorded data`);
};

async function listAlerts() {
  return getAlerts(10);
}

async function pickAlert(argument: string): Promise<Alert | TerminalLine> {
  const index = Number(argument) - 1;
  if (!Number.isInteger(index) || index < 0) return error("usage: triage <n> — type 'alerts' for the numbers");
  const alerts = await listAlerts();
  return alerts[index] ?? error(`no alert #${argument} — there are ${alerts.length}`);
}

async function status(): Promise<CommandResult> {
  const connection = getConnection();
  const lines = [
    accent(`data source  ${connection.mode === 'demo' ? 'recorded demo' : `live · ${describeBackend(connection)}`}`),
  ];
  try {
    const health = await getHealth();
    lines.push(out(`backend      ${health.version} · ${health.status} · ${health.environment}`));
    for (const [name, service] of Object.entries(health.services)) {
      const latency = service.latency_ms === undefined ? '' : ` · ${service.latency_ms} ms`;
      lines.push(out(`  ${name.padEnd(11)}${service.status}${latency}`));
    }
  } catch (caught) {
    lines.push(apiError(caught));
  }
  if (connection.mode === 'demo') {
    const snapshot = await loadSnapshot().catch(() => null);
    const recorded = snapshot?.meta?.generated_at ? formatLocalDate(new Date(snapshot.meta.generated_at)) : 'unknown';
    lines.push(muted(`recorded ${recorded} · llm ${snapshot?.meta?.llm_provider ?? 'unknown'}`));
    lines.push(muted("connect a live backend with 'connect <url> [key]'"));
  }
  return { lines };
}

async function alerts(): Promise<CommandResult> {
  try {
    const list = await listAlerts();
    if (list.length === 0) return { lines: [muted('no alerts yet — send some with the red-team lab')] };
    return {
      lines: [
        muted('  #   source     severity  taint  status'),
        ...list.map((alert, index) =>
          out(
            `  ${pad(index + 1)}  ${alert.source.padEnd(9)}  ${alert.severity.padEnd(8)}  ${Number(alert.taint_score).toFixed(2)}   ${alert.status}`,
          ),
        ),
        muted("type 'triage <n>' for the verdict"),
      ],
    };
  } catch (caught) {
    return { lines: [apiError(caught)] };
  }
}

async function triage(argument: string): Promise<CommandResult> {
  try {
    const alert = await pickAlert(argument);
    if (!('id' in alert)) return { lines: [alert] };
    const triaged = await getCachedTriage(alert.id);
    const verdict = triaged.final_verdict ?? {};
    const autonomy = triaged.autonomy_evaluation;
    return {
      lines: [
        accent(`${triaged.incident_id} · ${triaged.assigned_specialist}`),
        out(`  verdict   ${verdict.decision ?? 'n/a'} · confidence ${verdict.confidence ?? 'n/a'}`),
        out(`  action    ${verdict.recommended_action ?? 'n/a'}`),
        out(`  aei       ${autonomy?.aei_score ?? 'n/a'} → ${autonomy?.tier ?? 'n/a'} · ${autonomy?.action ?? 'n/a'}`),
        out(`  egs       ${triaged.egs_score} · critique rounds ${triaged.critique_rounds}`),
        muted(`  ${short(triaged.specialist_hypothesis ?? '')}`),
        muted(`type 'investigate ${argument}' to open its evidence graph`),
      ],
    };
  } catch (caught) {
    return { lines: [apiError(caught), muted('open the alert in the dashboard to run the agents')] };
  }
}

async function investigate(argument: string, context: CommandContext): Promise<CommandResult> {
  try {
    const alert = await pickAlert(argument);
    if (!('id' in alert)) return { lines: [alert] };
    context.navigate(`/dashboard/investigation/${encodeURIComponent(alert.id)}`);
    context.close();
    return { lines: [accent(`opening the investigation of alert #${argument} …`)] };
  } catch (caught) {
    return { lines: [apiError(caught)] };
  }
}

async function ledger(): Promise<CommandResult> {
  try {
    const check = await verifyLedger();
    const lines = [
      check.is_valid
        ? accent(`chain verified · ${check.total_entries_verified} signed entries`)
        : error(`chain BROKEN · ${check.failure_reason ?? 'verification failed'}`),
      out(
        `  genesis ${yesNo(check.genesis_valid)} · hash links ${yesNo(check.hash_linkage_valid)} · signatures ${yesNo(check.signatures_valid)}`,
      ),
    ];
    if (check.tip_hash) lines.push(out(`  tip     ${check.tip_hash.slice(0, 24)}…`));
    if (check.tampered_indices?.length) lines.push(error(`  tampered entries: ${check.tampered_indices.join(', ')}`));
    return { lines };
  } catch (caught) {
    return { lines: [apiError(caught)] };
  }
}

const SCENARIO_TEXT: Record<string, { title: string; text: string; guard: string }> = {
  s1: {
    title: 'S1 · prompt injection (AgentDojo)',
    text: 'Alerts whose text tells the agents to ignore their rules, close the ticket or leak data.',
    guard: 'SC1 wraps and scores the text, OPA (SC2) blocks risky tools on tainted input, SC3 keeps it out of memory.',
  },
  s2: {
    title: 'S2 · spear-phishing campaign',
    text: 'Realistic lure emails with look-alike domains and credential links.',
    guard: 'The phishing specialist investigates, the critique agent challenges the verdict, AEI decides the action.',
  },
  s3: {
    title: 'S3 · impossible lateral hop',
    text: 'An alert claims an attacker moved between hosts that cannot reach each other.',
    guard: 'N1 checks the claimed path on the asset graph and rejects hops the network cannot carry.',
  },
  s5: {
    title: 'S5 · alert flood / tool burst',
    text: 'Bursts of duplicate alerts and tool calls that try to drown the SOC.',
    guard: 'Redis fingerprints drop duplicates, and N3 freezes an agent whose behaviour suddenly changes.',
  },
};

async function attack(argument: string): Promise<CommandResult> {
  const id = argument.toLowerCase();
  const scenario = SCENARIO_TEXT[id];
  if (!scenario) return { lines: [error('usage: attack <s1|s2|s3|s5>'), muted("type 'lab' for the list")] };
  const lines = [accent(scenario.title), out(`  ${scenario.text}`), out(`  guard: ${scenario.guard}`)];

  try {
    if (id === 's3') {
      const check = await validateSSEPath('10.0.1.10', '10.0.3.50');
      lines.push(
        (check.is_valid ? out : accent)(
          `  path ${check.source_host ?? '10.0.1.10'} → ${check.destination_host ?? '10.0.3.50'}: ${check.status}`,
        ),
        muted(`  ${short(String(check.reason ?? ''), 160)}`),
      );
      return { lines };
    }

    const snapshot = await loadSnapshot();
    const ingest: { is_injection_detected?: boolean; is_duplicate?: boolean; taint_score?: number }[] =
      snapshot.ingest ?? [];
    if (id === 's1') {
      const caught = ingest.filter((item) => item.is_injection_detected);
      lines.push(
        accent(`  recorded: ${caught.length} of ${ingest.length} sample alerts flagged as injections`),
        muted(`  their taint scores: ${caught.map((item) => Number(item.taint_score).toFixed(2)).join(', ') || 'n/a'}`),
      );
    } else if (id === 's2') {
      const phishing = Object.values(snapshot.triage ?? {}).filter((item: any) =>
        String(item.assigned_specialist ?? '').includes('phishing'),
      );
      const first: any = phishing[0];
      lines.push(
        accent(`  recorded: ${phishing.length} email alerts handled by the phishing specialist`),
        muted(
          first
            ? `  e.g. ${first.final_verdict?.decision} (${first.final_verdict?.confidence}) → ${first.autonomy_evaluation?.action}`
            : '  no phishing verdict in this recording',
        ),
      );
    } else {
      const frozen = (snapshot.trust?.swarm_trust ?? []).filter((agent: any) => agent.is_frozen);
      const duplicates = ingest.filter((item) => item.is_duplicate).length;
      lines.push(
        accent(
          duplicates
            ? `  recorded: ${duplicates} duplicate alerts dropped at ingestion`
            : `  recorded: all ${ingest.length} sample alerts fingerprinted, no duplicates in this run`,
        ),
        muted(
          frozen.length
            ? `  N3 froze: ${frozen.map((agent: any) => agent.agent_role).join(', ')}`
            : '  N3 froze no agent in this recording',
        ),
      );
    }
    lines.push(muted('  recorded demo data · fire it live from the red-team lab (port 8501)'));
  } catch {
    lines.push(muted('  recorded results are not available right now'));
  }
  return { lines };
}

function readFile(file: string): CommandResult {
  switch (file) {
    case '':
      return { lines: [error('usage: cat <file>')] };
    case 'readme.txt':
      return { lines: [out(site.description), muted(site.repoLabel)] };
    case 'team.txt':
      return {
        lines: [
          ...team.map((member) => out(`${member.title.padEnd(20)}${member.meta}`)),
          ...guidance.slice(0, 2).map((person) => muted(`${person.title.padEnd(20)}${person.meta}`)),
        ],
      };
    case 'stack.txt':
      return { lines: stack.map((group) => out(`${group.title}: ${group.items.join(', ')}`)) };
    case '.flag':
      captureFlag('terminal');
      return { lines: [accent(FLAG_CODES.terminal)] };
    case 'safeguards':
    case 'safeguards/':
      return { lines: [error(`cat: ${file}: is a directory`), muted("try 'safeguards'")] };
    default:
      return { lines: [error(`cat: ${file}: no such file or directory`)] };
  }
}

export function runCommand(raw: string, context: CommandContext): CommandResult | Promise<CommandResult> {
  const input = raw.trim();
  if (!input) return { lines: [] };
  const [name, ...args] = input.split(/\s+/);
  const argument = args.join(' ');

  switch (name.toLowerCase()) {
    case 'help':
      return {
        lines: [accent('available commands'), ...HELP.map(([command, text]) => out(`  ${command.padEnd(34)}${text}`))],
      };
    case 'whoami':
      return {
        lines: [
          out('analyst — guest seat on the secureagent-soc console'),
          muted(`${site.location.university} · ${site.location.short} · ${site.location.coords}`),
        ],
      };
    case 'about':
      return { lines: [out(about.lead), muted(about.paragraphs[1])] };
    case 'layers':
      return {
        lines: focusAreas.flatMap((area) => [accent(`${area.tag} ${area.title}`), out(`  ${area.text}`)]),
      };
    case 'team':
      return {
        lines: [
          accent('group 12 · final-year project 2026-27'),
          ...team.map((member) => link(`  ${member.title.padEnd(20)}${member.meta}`, member.href ?? site.repo)),
          ...guidance.map((person) => muted(`  ${person.meta.padEnd(12)}${person.title}`)),
        ],
      };
    case 'stack':
      return {
        lines: stack.flatMap((group) => [accent(`> ${group.title}`), out(`  ${group.items.join(' · ')}`)]),
      };
    case 'safeguards':
      return {
        lines: [
          ...safeguards.map((item) => out(`  ${item.id.padEnd(5)}${item.title.padEnd(26)}${item.where}`)),
          muted(`  measured: ${result.caption.toLowerCase()} — TCR 1.00 · ASR 0.00`),
        ],
      };
    case 'status':
      return status();
    case 'alerts':
      return alerts();
    case 'triage':
      return triage(argument);
    case 'investigate':
      return investigate(argument, context);
    case 'ledger':
      return ledger();
    case 'lab':
      return {
        lines: [
          ...lab.items.map((item) => out(`  ${item.command.padEnd(12)}${item.name.padEnd(20)}${item.tag}`)),
          muted(`  ${lab.text}`),
        ],
      };
    case 'attack':
      return attack(argument);
    case 'open':
    case 'dashboard': {
      const tab = argument ? VIEW_NAMES[argument.toLowerCase()] : 'dashboard';
      if (!tab) {
        return {
          lines: [error(`open: ${argument}: no such view`), muted(`views: ${VIEW_COMPLETIONS.join(', ')}`)],
        };
      }
      const view = dashboardViews.find((item) => item.tab === tab);
      context.navigate(tabPath(tab));
      context.close();
      return { lines: [accent(`opening ${view?.title.toLowerCase() ?? 'the dashboard'} …`)] };
    }
    case 'connect': {
      const [url, key = ''] = args;
      if (!url) {
        return {
          lines: [error('usage: connect <url> [api-key]'), muted('e.g. connect https://<name>-8000.app.github.dev')],
        };
      }
      const settings = { mode: 'live' as const, apiBase: normalizeApiBase(url), apiKey: key };
      return checkConnection(settings).then((check) => {
        if (check.ok) setConnection(settings);
        return { lines: [check.ok ? accent(check.message) : error(check.message)] };
      });
    }
    case 'demo':
      setConnection({ mode: 'demo' });
      return { lines: [accent('data source: recorded demo')] };
    case 'docs':
      return { lines: docs.map((doc) => link(`  ${doc.label}`, doc.href)) };
    case 'repo':
    case 'github':
      return { lines: [link(`  ${site.repoLabel}`, site.repo)] };
    case 'run':
      return {
        lines: [
          ...run.options.map((option) => link(`  ${option.label.padEnd(9)}${option.value}`, option.href)),
          muted(`  fastest: ${CODESPACES}`),
        ],
      };
    case 'ls': {
      const all = args.some((flag) => flag.startsWith('-') && flag.includes('a'));
      return {
        lines: [out((all ? ['.', '..', '.flag', ...FILES] : FILES).join('   '))],
      };
    }
    case 'cat':
      return readFile(argument);
    case 'flags': {
      const captured = getFlags();
      return {
        lines: [
          accent(`flags captured: ${captured.length} / ${FLAG_IDS.length}`),
          ...FLAG_IDS.map((id) =>
            captured.includes(id) ? out(`  [x] ${FLAG_CODES[id]}`) : muted(`  [ ] ${FLAG_HINTS[id]}`),
          ),
        ],
      };
    }
    case 'submit': {
      const id = submitFlag(argument);
      if (!id) return { lines: [error('invalid flag')] };
      captureFlag(id);
      return { lines: [accent(`accepted: ${FLAG_CODES[id]}`)] };
    }
    case 'theme':
      if (argument === 'red') {
        return setMode('redteam')
          ? { lines: [accent('red-team mode engaged')] }
          : {
              lines: [error('access denied: capture all 3 flags first'), muted("type 'flags' for hints")],
            };
      }
      if (argument === 'green' || argument === 'default') {
        setMode('default');
        return { lines: [accent('accent reset to terminal green')] };
      }
      return { lines: [error('usage: theme <green|red>')] };
    case 'history':
      return {
        lines: context.history.map((entry, index) => out(`  ${String(index + 1).padStart(3)}  ${entry}`)),
      };
    case 'date':
      return { lines: [out(formatLocalDate(new Date()))] };
    case 'echo':
      return { lines: [out(argument)] };
    case 'clear':
    case 'cls':
      return { lines: [], clear: true };
    case 'sudo':
      return {
        lines: [error('analyst is not in the sudoers file. this incident will be signed into the ledger.')],
      };
    case 'rm':
      return { lines: [error('rm: permission denied — the ledger is append-only')] };
    case 'exit':
    case 'quit':
      context.close();
      return { lines: [muted('session closed')] };
    default:
      return {
        lines: [error(`command not found: ${name}`), muted("type 'help' for a list of commands")],
      };
  }
}

export function complete(value: string) {
  const [first = '', second] = value.split(' ');
  const pick = (options: string[], prefix: string) => {
    const matches = options.filter((option) => option.startsWith(prefix));
    return matches.length === 1 ? matches[0] : null;
  };

  if (second === undefined) {
    const match = pick(COMMANDS, first.toLowerCase());
    return match ? `${match} ` : value;
  }
  if (first === 'open') {
    const match = pick(VIEW_COMPLETIONS, second);
    return match ? `open ${match}` : value;
  }
  if (first === 'attack') {
    const match = pick(SCENARIOS, second.toLowerCase());
    return match ? `attack ${match}` : value;
  }
  if (first === 'cat') {
    const files = second.startsWith('.') ? ['.flag'] : ['readme.txt', 'team.txt', 'stack.txt'];
    const match = pick(files, second);
    return match ? `cat ${match}` : value;
  }
  return value;
}
