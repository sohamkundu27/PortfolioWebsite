import { stats } from "@/content/site";
import { CountUp } from "@/components/ui/count-up";

export function Stats() {
  return (
    <section className="border-y border-hairline bg-surface/40">
      <div className="max-w-content mx-auto px-5 sm:px-8 grid grid-cols-2 md:grid-cols-5 divide-x divide-hairline">
        {stats.map((stat) => (
          <div key={stat.id} className="py-10 px-4 sm:px-6 text-center md:text-left">
            <div className="font-headline text-4xl sm:text-5xl text-[var(--text)]">
              <CountUp value={stat.value} prefix={stat.prefix} suffix={stat.suffix} />
            </div>
            <p className="mt-2 font-mono text-[11px] sm:text-xs tracking-[0.08em] uppercase text-[var(--text)]">
              {stat.label}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted">{stat.sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
