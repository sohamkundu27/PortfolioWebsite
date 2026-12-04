"use client";

import { useInView } from "@/hooks/use-in-view";

interface RevealTextProps {
  text: string;
  className?: string;
  as?: "p" | "h2";
}

export function RevealText({ text, className = "", as = "p" }: RevealTextProps) {
  const { ref, inView } = useInView<HTMLParagraphElement | HTMLHeadingElement>({ threshold: 0.3 });
  const words = text.split(" ");
  const Tag = as;

  return (
    <Tag ref={ref} className={className}>
      {words.map((word, i) => (
        <span
          key={i}
          className="transition-colors duration-500 ease-signal"
          style={{
            color: inView ? "var(--text)" : "var(--muted)",
            transitionDelay: `${i * 22}ms`,
          }}
        >
          {word}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
