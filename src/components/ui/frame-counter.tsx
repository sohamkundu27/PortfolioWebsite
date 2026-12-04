"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export function FrameCounter({ className = "" }: { className?: string }) {
  const reducedMotion = useReducedMotion();
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    let raf: number;
    const tick = () => {
      setFrame((f) => (f + 1) % 999999);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  return (
    <span className={className} suppressHydrationWarning>
      FRAME {frame.toString().padStart(6, "0")}
    </span>
  );
}
