import Header from './components/Header';
import Hero from './sections/Hero';
import Intro from './sections/Intro';
import Projects from './sections/Projects';
import Bilan from './sections/Bilan';
import Stage from './sections/Stage';
import Loisirs from './sections/Loisirs';
import Scenery from './components/Scenery';
import Voyages from './sections/Voyages';
import BackToTop from './components/BackToTop';
import Skills from './sections/Skills';
import Contact from './sections/Contact';
import Footer from './sections/Footer';
import { ui } from './data/content';

export default function App() {
  return (
    <>
      <a
        href="#contenu"
        className="bg-ink text-bg fixed top-3 left-3 z-[100] -translate-y-[calc(6rem+var(--runway))] px-4 py-3 focus-visible:translate-y-0"
      >
        {ui.skip}
      </a>
      <Header />
      <main id="contenu" tabIndex={-1} className="outline-none">
        <Hero />
        <Intro />
        {/* One black behind the four: the aurora of each (Aurora.tsx) starts over the end of the one above */}
        <div className="bg-bg relative isolate overflow-x-clip">
          <Skills />
          <Projects />
          <Bilan />
          <Stage />
        </div>
        <Scenery>
          <Loisirs />
          <Voyages />
          <Contact />
          <Footer />
        </Scenery>
      </main>
      <BackToTop />
    </>
  );
}
