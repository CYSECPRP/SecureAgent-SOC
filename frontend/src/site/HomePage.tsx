import { useDocumentTitle } from '../lib/useDocumentTitle';
import About from '../sections/About';
import Dashboard from '../sections/Dashboard';
import Hero from '../sections/Hero';
import Lab from '../sections/Lab';
import Marquee from '../sections/Marquee';
import Results from '../sections/Results';
import Run from '../sections/Run';
import Safeguards from '../sections/Safeguards';
import Stack from '../sections/Stack';
import { site } from './content';

export function HomePage() {
  useDocumentTitle(`${site.name} — Autonomous multi-agent SOC | Final-year project`);

  return (
    <>
      <Hero />
      <Marquee />
      <section id="about" aria-labelledby="about-title">
        <About />
        <Stack />
        <Safeguards />
        <Results />
      </section>
      <Dashboard />
      <Lab />
      <Run />
    </>
  );
}
