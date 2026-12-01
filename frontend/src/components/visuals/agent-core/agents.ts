/** The specialist agents that orbit the core; names and roles match the backend's agent ids. */
export const AGENTS = [
  { id: 'triage_agent', name: 'Triage', role: 'Routes and investigates' },
  { id: 'phishing_agent', name: 'Phishing', role: 'Emails, lures, links' },
  { id: 'malware_agent', name: 'Malware', role: 'Files and processes' },
  { id: 'threat_intel_agent', name: 'Threat intel', role: 'Indicators and reputation' },
  { id: 'critique_agent', name: 'Critic', role: 'N2 · challenges every verdict' },
] as const;

export type AlertKind = 'clean' | 'tainted';

export type CoreEvent = { type: 'verdict' | 'blocked'; agent?: number };

export type CoreHandle = {
  /** Sends one alert into the scene: clean ones are triaged, tainted ones stop at the shield. */
  spawn: (kind?: AlertKind) => void;
};
