import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Github, Menu, Rocket, Shield, ShieldCheck, X } from 'lucide-react';
import { Link, hrefFor } from '../lib/router';
import { DemoPreview } from './DemoPreview';
import {
  CODESPACES,
  REPO,
  agents,
  autonomyTiers,
  blob,
  controls,
  datasets,
  docs,
  footerLinks,
  guides,
  heroStats,
  layers,
  methods,
  navLinks,
  problems,
  runOptions,
  stack,
  targets,
  team,
  tree,
} from './content';

const tierColors = {
  emerald: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
};

const SectionHeading: React.FC<{
  id: string;
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}> = ({ id, eyebrow, title, children }) => (
  <div className="max-w-3xl">
    <p className="text-xs font-mono uppercase tracking-[0.2em] text-cyan-400">{eyebrow}</p>
    <h2 id={id} className="mt-2 text-2xl md:text-3xl font-bold text-white tracking-tight">
      {title}
    </h2>
    {children && <p className="mt-3 text-slate-400 leading-relaxed">{children}</p>}
  </div>
);

const CodeLink: React.FC<{ path: string }> = ({ path }) => (
  <a
    href={path.includes('.') ? blob(path) : tree(path)}
    target="_blank"
    rel="noreferrer"
    className="mt-3 inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 hover:text-cyan-300 break-all"
  >
    {path.replace('backend/src/', 'src/')} <ExternalLink className="w-3 h-3 shrink-0" />
  </a>
);

const SiteHeader: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#030712]/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Shield className="w-5 h-5" />
          </span>
          <span className="font-bold tracking-wide text-white">
            SecureAgent<span className="text-cyan-400">-SOC</span>
          </span>
        </a>
        <nav className="hidden lg:flex items-center gap-6 text-sm text-slate-400" aria-label="Sections">
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-white transition-colors">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href={REPO}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
            aria-label="Source code on GitHub"
          >
            <Github className="w-5 h-5" />
          </a>
          <Link
            to="/dashboard"
            className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-semibold shadow-lg shadow-cyan-500/20"
          >
            Dashboard
          </Link>
          <button
            className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800/60"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          className="lg:hidden border-t border-slate-800 px-4 py-3 grid grid-cols-2 gap-2 text-sm"
          aria-label="Sections"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="px-3 py-2 rounded-lg text-slate-300 hover:bg-slate-800/60"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
};

export const HomePage: React.FC = () => {
  useEffect(() => {
    document.title = 'SecureAgent-SOC | Autonomous multi-agent SOC';
  }, []);

  return (
    <div id="top" className="min-h-screen bg-[#030712] text-slate-100">
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden" aria-labelledby="hero-title">
          <div className="absolute inset-0 bg-grid opacity-40" aria-hidden />
          <div
            className="absolute -top-40 -left-32 w-[32rem] h-[32rem] rounded-full bg-cyan-500/10 blur-3xl"
            aria-hidden
          />
          <div
            className="absolute -bottom-40 right-0 w-[28rem] h-[28rem] rounded-full bg-emerald-500/10 blur-3xl"
            aria-hidden
          />
          <div className="relative mx-auto max-w-6xl px-4 md:px-6 py-16 md:py-24 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider px-3 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
                <ShieldCheck className="w-3.5 h-3.5" /> Final-year project · Dayananda Sagar University
              </p>
              <h1
                id="hero-title"
                className="mt-5 text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.1]"
              >
                AI agents that triage security alerts,{' '}
                <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                  with checks they cannot skip.
                </span>
              </h1>
              <p className="mt-5 text-lg text-slate-300 leading-relaxed">
                SecureAgent-SOC is an automated Security Operations Center. A team of AI agents investigates each alert,
                while five verification methods and three security controls make sure the evidence is real, attacks
                hidden in the data are contained, and every decision is signed into a tamper-evident log.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold shadow-lg shadow-cyan-500/25"
                >
                  Open the dashboard <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href={REPO}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-700 hover:border-slate-500 hover:bg-slate-900 text-slate-100 font-semibold"
                >
                  <Github className="w-4 h-4" /> Source code
                </a>
                <a
                  href={CODESPACES}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-700 hover:border-slate-500 hover:bg-slate-900 text-slate-100 font-semibold"
                >
                  <Rocket className="w-4 h-4" /> Run it live
                </a>
              </div>
              <dl className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {heroStats.map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-3">
                    <dt className="sr-only">{stat.label}</dt>
                    <dd className="text-xl font-bold text-white">{stat.value}</dd>
                    <dd className="text-[11px] leading-snug text-slate-400 mt-0.5">{stat.label}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <DemoPreview />
          </div>
        </section>

        {/* Problem and answer */}
        <section id="overview" className="scroll-mt-20 border-t border-slate-800/80" aria-labelledby="overview-title">
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-20">
            <SectionHeading id="overview-title" eyebrow="Why" title="Three reasons SOC teams do not trust AI yet">
              Large language models are fast at reading alerts, but in a security team a wrong or manipulated answer is
              expensive. SecureAgent-SOC is built around the three risks below.
            </SectionHeading>
            <div className="mt-10 grid md:grid-cols-3 gap-5">
              {problems.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                    <Icon className="w-6 h-6 text-rose-400" aria-hidden />
                    <h3 className="mt-4 font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.problem}</p>
                    <p className="mt-4 text-sm text-slate-200 leading-relaxed border-l-2 border-cyan-500/60 pl-3">
                      {item.answer}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-slate-800/80 bg-slate-950/40"
          aria-labelledby="how-title"
        >
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-20">
            <SectionHeading
              id="how-title"
              eyebrow="How it works"
              title="From raw alert to signed verdict in three layers"
            />
            <ol className="mt-10 grid md:grid-cols-3 gap-5">
              {layers.map((layer, index) => {
                const Icon = layer.icon;
                return (
                  <li key={layer.title} className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                    <div className="flex items-center gap-3">
                      <span className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                        <Icon className="w-5 h-5" aria-hidden />
                      </span>
                      <div>
                        <p className="text-[11px] font-mono text-cyan-400">{layer.step}</p>
                        <h3 className="font-semibold text-white">{layer.title}</h3>
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-slate-400 leading-relaxed">{layer.text}</p>
                    {index < layers.length - 1 && (
                      <ArrowRight
                        className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-600"
                        aria-hidden
                      />
                    )}
                  </li>
                );
              })}
            </ol>

            <figure className="mt-12 rounded-2xl border border-slate-800 bg-white p-3 md:p-5">
              <a
                href={hrefFor('/images/workflow.png')}
                target="_blank"
                rel="noreferrer"
                title="Open the full-size diagram"
              >
                <img
                  src={hrefFor('/images/workflow.png')}
                  alt="Workflow diagram: Layer 1 data collector, Layer 2 AI team with the security controls and specialist agents, Layer 3 dashboard, and where N1 to N5 attach."
                  loading="lazy"
                  className="w-full h-auto rounded-lg"
                />
              </a>
              <figcaption className="mt-3 text-center text-xs text-slate-600">
                The full workflow and where each verification method (N1–N5) hooks in. Click to enlarge.
              </figcaption>
            </figure>

            <div className="mt-12 grid lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <h3 className="font-semibold text-white">The specialist agents</h3>
                <ul className="mt-4 grid sm:grid-cols-2 gap-4">
                  {agents.map((agent) => {
                    const Icon = agent.icon;
                    return (
                      <li key={agent.title} className="flex gap-3">
                        <Icon className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" aria-hidden />
                        <div>
                          <p className="text-sm font-medium text-slate-200">{agent.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{agent.text}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <h3 className="font-semibold text-white">Autonomy Escalation Index (AEI)</h3>
                <p className="mt-2 text-xs text-slate-400">
                  Agent trust, how certain the answer is and how critical the asset is decide how much the system may do
                  on its own.
                </p>
                <ul className="mt-4 space-y-3">
                  {autonomyTiers.map((tier) => (
                    <li key={tier.tier} className="flex items-start gap-3">
                      <span
                        className={`text-[11px] font-mono font-bold px-2 py-1 rounded border ${tierColors[tier.color]}`}
                      >
                        {tier.tier}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-200">{tier.title}</p>
                        <p className="text-xs text-slate-400">{tier.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Safeguards */}
        <section
          id="safeguards"
          className="scroll-mt-20 border-t border-slate-800/80"
          aria-labelledby="safeguards-title"
        >
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-20">
            <SectionHeading
              id="safeguards-title"
              eyebrow="Safeguards"
              title="Five verification methods, three security controls"
            >
              The methods run in the background of every investigation. Each card links to its code.
            </SectionHeading>
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...methods, ...controls].map((item) => {
                const Icon = item.icon;
                const isControl = item.id.startsWith('SC');
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 flex flex-col"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-mono font-bold px-2 py-1 rounded border ${
                          isControl
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                            : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                        }`}
                      >
                        {item.id}
                      </span>
                      <Icon className={`w-5 h-5 ${isControl ? 'text-amber-300' : 'text-cyan-400'}`} aria-hidden />
                    </div>
                    <h3 className="mt-4 font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-400 leading-relaxed flex-1">{item.text}</p>
                    <CodeLink path={item.code} />
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Results */}
        <section
          id="results"
          className="scroll-mt-20 border-t border-slate-800/80 bg-slate-950/40"
          aria-labelledby="results-title"
        >
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-20">
            <SectionHeading id="results-title" eyebrow="Results" title="What is measured, and what comes next">
              We only show numbers that a script in the repository produces. Full evaluation on held-out data is the
              next stage.
            </SectionHeading>
            <div className="mt-10 grid lg:grid-cols-3 gap-5">
              <article className="rounded-2xl border border-emerald-500/30 bg-emerald-950/10 p-6">
                <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-300">Measured</p>
                <h3 className="mt-2 font-semibold text-white">Red-team guardrail benchmark</h3>
                <p className="mt-3 text-4xl font-extrabold text-white">
                  50
                  <span className="text-lg text-slate-400"> / 50 contained</span>
                </p>
                <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                  AgentDojo prompt injections, delimiter escapes, impossible lateral hops and tool-flood bursts sent
                  through SC1, N1 and N3. A case counts as contained when it is flagged as tainted (τ ≥ 0.4), detected
                  as an injection, or stopped by N1 or N3.
                </p>
                <p className="mt-3 text-xs text-slate-500">
                  Synthetic cases, guardrails only (not an end-to-end LLM run).{' '}
                  <a
                    className="text-cyan-400 hover:underline"
                    href={blob('evaluation/scripts/red_team_injection.py')}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Script
                  </a>
                </p>
              </article>
              <article className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">Checked on every change</p>
                <h3 className="mt-2 font-semibold text-white">Engineering</h3>
                <ul className="mt-4 space-y-3 text-sm text-slate-300">
                  <li className="flex gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden /> 86 backend tests
                    against real PostgreSQL, Redis, Qdrant and OPA in GitHub Actions
                  </li>
                  <li className="flex gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden /> The full production
                    stack is built and probed: HTTPS, API keys, only the proxy exposed
                  </li>
                  <li className="flex gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden /> The demo data on this
                    site is recorded from the running API by CI
                  </li>
                </ul>
              </article>
              <article className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <p className="text-[11px] font-mono uppercase tracking-wider text-amber-300">In progress</p>
                <h3 className="mt-2 font-semibold text-white">Evaluation targets</h3>
                <table className="mt-4 w-full text-sm">
                  <tbody>
                    {targets.map((metric) => (
                      <tr key={metric.id} className="border-b border-slate-800 last:border-0">
                        <th scope="row" className="py-2 pr-2 text-left font-mono text-cyan-300 font-semibold">
                          {metric.id}
                        </th>
                        <td className="py-2 pr-2 text-slate-400">{metric.name}</td>
                        <td className="py-2 text-right font-mono text-slate-200 whitespace-nowrap">{metric.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
            </div>

            <div className="mt-10 grid lg:grid-cols-[2fr_1fr] gap-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <h3 className="font-semibold text-white">Built with</h3>
                <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {stack.map((group) => (
                    <div key={group.group}>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">{group.group}</p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {group.items.map((item) => (
                          <li key={item} className="text-xs px-2 py-1 rounded-md bg-slate-800/70 text-slate-200">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <h3 className="font-semibold text-white">Data</h3>
                <p className="mt-2 text-sm text-slate-400">
                  91,263 alerts from six public datasets in one format, split 70 / 15 / 15 into a live stream, a
                  knowledge base and a held-out test set.
                </p>
                <ul className="mt-3 space-y-1 text-xs text-slate-300 list-disc list-inside">
                  {datasets.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
                <a
                  className="mt-3 inline-block text-xs text-cyan-400 hover:underline"
                  href={blob('data/README.md')}
                  target="_blank"
                  rel="noreferrer"
                >
                  Sources and licences
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Team */}
        <section id="team" className="scroll-mt-20 border-t border-slate-800/80" aria-labelledby="team-title">
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-20">
            <SectionHeading id="team-title" eyebrow="Team" title="Group 12, final-year project 2026-27">
              Department of Computer Science and Engineering (Cyber Security), School of Engineering, Dayananda Sagar
              University, Bangalore.
            </SectionHeading>
            <ul className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-5">
              {team.map((member) => (
                <li key={member.login} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 text-center">
                  <img
                    src={`https://avatars.githubusercontent.com/u/${member.id}?v=4&s=160`}
                    alt=""
                    width={80}
                    height={80}
                    loading="lazy"
                    className="mx-auto w-20 h-20 rounded-full border border-slate-700"
                  />
                  <p className="mt-3 font-semibold text-white">{member.name}</p>
                  <a
                    href={`https://github.com/${member.login}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-cyan-400 hover:underline"
                  >
                    @{member.login}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              {guides.map((guide) => (
                <div key={guide.name} className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-2 text-sm">
                  <span className="text-slate-200 font-medium">{guide.name}</span>
                  <span className="text-slate-500"> · {guide.role}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Docs */}
        <section
          id="docs"
          className="scroll-mt-20 border-t border-slate-800/80 bg-slate-950/40"
          aria-labelledby="docs-title"
        >
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-20">
            <SectionHeading id="docs-title" eyebrow="Docs" title="Reports, research and guides" />
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {docs.map((doc) => {
                const Icon = doc.icon;
                return (
                  <a
                    key={doc.title}
                    href={doc.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group rounded-2xl border border-slate-800 bg-slate-900/40 p-6 hover:border-cyan-500/40 transition-colors"
                  >
                    <Icon className="w-5 h-5 text-cyan-400" aria-hidden />
                    <h3 className="mt-3 font-semibold text-white flex items-center gap-1.5">
                      {doc.title}
                      <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300" aria-hidden />
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">{doc.text}</p>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* Run it */}
        <section id="run" className="scroll-mt-20 border-t border-slate-800/80" aria-labelledby="run-title">
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-20">
            <SectionHeading id="run-title" eyebrow="Try it" title="Run the whole system yourself">
              The dashboard on this site replays a recorded run. To see it work live, start the backend in one of these
              ways and connect the dashboard to it.
            </SectionHeading>
            <div className="mt-10 grid md:grid-cols-3 gap-5">
              {runOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <article
                    key={option.title}
                    className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 flex flex-col"
                  >
                    <Icon className="w-5 h-5 text-cyan-400" aria-hidden />
                    <h3 className="mt-3 font-semibold text-white">{option.title}</h3>
                    <p className="mt-2 text-sm text-slate-400 leading-relaxed flex-1">{option.text}</p>
                    <a
                      href={option.action.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200"
                    >
                      {option.action.label} <ArrowRight className="w-4 h-4" />
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80">
        <div className="mx-auto max-w-6xl px-4 md:px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p>SecureAgent-SOC · MIT License · Built by Group 12, Dayananda Sagar University</p>
          <ul className="flex items-center gap-5">
            {footerLinks.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 hover:text-slate-200"
                  >
                    <Icon className="w-4 h-4" aria-hidden /> {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </footer>
    </div>
  );
};
