"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const SlamScene = dynamic(() => import("./SlamScene").then((m) => m.SlamScene), {
  ssr: false,
});

export function HeroCanvasLoader() {
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    setIsMobile(window.matchMedia("(max-width: 767px)").matches);
    // Mount the 3D scene only after first paint, so it never competes with LCP.
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!ready || reducedMotion || isMobile) return null;

  return (
    <div className="absolute inset-0" aria-hidden="true">
      <SlamScene />
    </div>
  );
}
