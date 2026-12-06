import { Nav } from "@/components/sections/Nav";
import { Hero } from "@/components/sections/Hero";
import { Experience } from "@/components/sections/Experience";
import { Projects } from "@/components/sections/Projects";
import { Awards } from "@/components/sections/Awards";
import { Contact } from "@/components/sections/Contact";
import { SeverityNumber } from "@opentelemetry/api-logs";
import { Footer } from "@/components/sections/Footer";
import { posthogLogger } from "@/instrumentation";

export default function Home() {
  posthogLogger?.emit({
    body: "Portfolio home page rendered",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      route: "/",
    },
  });

  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Experience />
        <Projects />
        <Awards />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
