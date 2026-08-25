import Navigation from "./components/Navigation";
import Hero from "./components/Hero";
import About from "./components/About";
import ResearchInterests from "./components/ResearchInterests";
import ResearchProjects from "./components/ResearchProjects";
import Projects from "./components/Projects";
import Experience from "./components/Experience";
import Skills from "./components/Certifications";
import PersonalNote from "./components/PersonalNote";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Reveal from "./components/Reveal";
import BackToTop from "./components/BackToTop";

export default function App() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0a] transition-colors duration-300">
      <Navigation />
      <Hero />
      <Reveal><About /></Reveal>
      <Reveal><ResearchInterests /></Reveal>
      <Reveal><ResearchProjects /></Reveal>
      <Reveal><Projects /></Reveal>
      <Reveal><Experience /></Reveal>
      <Reveal><Skills /></Reveal>
      <Reveal><PersonalNote /></Reveal>
      <Reveal><Contact /></Reveal>
      <Footer />
      <BackToTop />
    </div>
  );
}