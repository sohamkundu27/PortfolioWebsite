"use client";

import { useEffect, useState } from "react";
import { watchMediaQuery } from "@/lib/animation-lifecycle";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    return watchMediaQuery(query, sync);
  }, []);

  return reduced;
}
