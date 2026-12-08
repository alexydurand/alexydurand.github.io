import useSmoothScroll from './hooks/useSmoothScroll';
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
import HongKong from './sections/HongKong';
import Contact from './sections/Contact';
import Footer from './sections/Footer';
import { ui } from './data/content';

export default function App() {
  useSmoothScroll();
  return (
    <>
      <a
        href="#contenu"
        className="bg-ink text-bg fixed top-3 left-3 z-[100] -translate-y-24 px-4 py-3 focus-visible:translate-y-0"
      >
        {ui.skip}
      </a>
      <Header />
      <main id="contenu" tabIndex={-1} className="outline-none">
        <Hero />
        <Intro />
        <Skills />
        <Projects />
        <Bilan />
        <Stage />
        <Scenery>
          <Loisirs />
          <Voyages />
        </Scenery>
        <HongKong />
        <Contact />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
