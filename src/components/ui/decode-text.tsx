"use client";

import { useEffect, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const GLYPHS = "01ABCDEFGHIJKLMNOPQRSTUVWXYZ[]/_";

interface DecodeTextProps {
  text: string;
  className?: string;
  durationMs?: number;
}

export function DecodeText({ text, className = "", durationMs = 500 }: DecodeTextProps) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(reducedMotion ? text : "");

  useEffect(() => {
    if (!inView) return;
    if (reducedMotion) {
      setDisplay(text);
      return;
    }
    const totalFrames = Math.max(6, Math.round(durationMs / 32));
    let frame = 0;
    const id = setInterval(() => {
      frame++;
      const revealCount = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split("")
        .map((ch, i) => {
          if (ch === " ") return " ";
          if (i < revealCount) return text[i];
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join("");
      setDisplay(next);
      if (frame >= totalFrames) {
        setDisplay(text);
        clearInterval(id);
      }
    }, 32);
    return () => clearInterval(id);
  }, [inView, text, durationMs, reducedMotion]);

  return (
    <span ref={ref} className={className}>
      {display || " "}
    </span>
  );
}
