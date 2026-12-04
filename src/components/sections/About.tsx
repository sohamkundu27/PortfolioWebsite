import { aboutText } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";
import { RevealText } from "@/components/ui/reveal-text";

export function About() {
  return (
    <section id="about" className="py-24 sm:py-28 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="03" label="About" />
        <RevealText
          as="h2"
          text={aboutText}
          className="mt-6 font-headline text-2xl sm:text-4xl leading-[1.25] max-w-4xl"
        />
      </div>
    </section>
  );
}
