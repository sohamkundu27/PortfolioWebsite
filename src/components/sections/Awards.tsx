import { awards } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";
import { AwardsBoard } from "@/components/awards/AwardsBoard";

export function Awards() {
  return (
    <section id="awards" className="py-24 sm:py-28 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="03" label="Awards" />
        <AwardsBoard awards={awards} />
      </div>
    </section>
  );
}
