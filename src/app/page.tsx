import About from "@/app/components/about/About";
import Contact from "@/app/components/contact/Contact";
import Expertise from "@/app/components/expertise/Expertise";
import Hero from "@/app/components/hero/Hero";
import Lab from "@/app/components/lab/Lab";
import Journey from "@/app/components/record/Journey";
import Systems from "@/app/components/systems/Systems";
import Work from "@/app/components/work/Work";
import World from "@/app/components/world/World";

export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <Hero />
      <About />
      <Work />
      <Expertise />
      <Systems />
      <Journey />
      <Lab />
      <Contact />
      <World />
    </main>
  );
}
