import { useDocumentTitle } from '../lib/useDocumentTitle';
import Dashboard from '../sections/Dashboard';
import Hero from '../sections/Hero';
import HowItWorks from '../sections/HowItWorks';
import Results from '../sections/Results';
import Run from '../sections/Run';
import Safeguards from '../sections/Safeguards';
import { site } from './content';

export function HomePage() {
  useDocumentTitle(`${site.name} — Autonomous multi-agent SOC | Final-year project`);

  return (
    <>
      <Hero />
      <HowItWorks />
      <Safeguards />
      <Results />
      <Dashboard />
      <Run />
    </>
  );
}
