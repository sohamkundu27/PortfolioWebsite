import { ExternalLink } from "lucide-react";
import { awards } from "@/content/site";
import { SectionLabel } from "@/components/ui/section-label";

export function Awards() {
  return (
    <section id="awards" className="py-24 sm:py-28 border-t border-hairline">
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <SectionLabel index="03" label="Awards" />
        <h2 className="font-headline text-4xl sm:text-5xl mt-3 mb-10">Recognition</h2>

        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-hairline text-muted uppercase tracking-wide text-left">
                <th className="py-2 pr-4 font-normal">Place</th>
                <th className="py-2 pr-4 font-normal">Event</th>
                <th className="py-2 pr-4 font-normal hidden sm:table-cell">Detail</th>
                <th className="py-2 font-normal">Link</th>
              </tr>
            </thead>
            <tbody>
              {awards.map((award) => (
                <tr key={award.event} className="border-b border-hairline align-top">
                  <td className="py-3 pr-4 text-accent-text whitespace-nowrap">{award.place}</td>
                  <td className="py-3 pr-4 text-[var(--text)]">{award.event}</td>
                  <td className="py-3 pr-4 text-muted hidden sm:table-cell max-w-md">{award.detail}</td>
                  <td className="py-3">
                    {award.link && (
                      <a
                        href={award.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="focus-ring inline-flex items-center gap-1 text-accent-text hover:underline"
                        aria-label={`Link for ${award.event}`}
                      >
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
