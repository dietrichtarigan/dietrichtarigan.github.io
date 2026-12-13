import Navigation from "./components/Navigation";
import Hero from "./components/Hero";
import About from "./components/About";
import ResearchProjects from "./components/ResearchProjects";
import Instruments from "./components/Instruments";
import Projects from "./components/Projects";
import VibeCoding from "./components/VibeCoding";
import Experience from "./components/Experience";
import Skills from "./components/Skills";
import Certificates from "./components/Certificates";
import School from "./components/School";
import Organizations from "./components/Organizations";
import LectureNotes from "./components/LectureNotes";
import Photography from "./components/Photography";
import Music from "./components/Music";
import PersonalNote from "./components/PersonalNote";
import Contact from "./components/Contact";
import DraftBar from "./components/DraftBar";
import { isDraftView } from "./content/useContent";

export default function App() {
  return (
    <>
      <a
        href="#about"
        className="button fixed left-4 top-2 z-[60] -translate-y-20 focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <Navigation />
      <Hero />
      <main>
        <About />
        <ResearchProjects />
        <Instruments />
        <Projects />
        <VibeCoding />
        <section id="experience" className="wrap section">
          <h2 className="heading">Experience</h2>
          <div className="mt-14 grid gap-x-20 gap-y-16 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <Experience />
            <Skills />
          </div>
        </section>
        <Certificates />
        <School />
        <Organizations />
        <LectureNotes />
        <Photography />
        <Music />
        <PersonalNote />
        <Contact />
      </main>
      {isDraftView && <DraftBar />}
    </>
  );
}
