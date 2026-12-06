"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ElementType, ComponentPropsWithoutRef } from "react";
import { watchViewport } from "@/lib/animation-lifecycle";
import { hasCompleted, markCompleted, runDecrypt } from "@/lib/decrypt-scheduler";

type DecryptTextProps<T extends ElementType> = {
  text: string;
  // A stable key for this element's "already animated" state. Falls back to
  // text + a per-mount id, but pass one explicitly for list items that can
  // remount (Timeline/Pose Graph/Inspector entries, card flips) so the
  // animation is tied to the underlying item, not the DOM node's lifetime.
  id?: string;
  as?: T;
  trigger?: "immediate" | "viewport";
} & Omit<ComponentPropsWithoutRef<T>, "as" | "id">;

export function DecryptText<T extends ElementType = "span">({
  text,
  id,
  as,
  trigger = "viewport",
  ...rest
}: DecryptTextProps<T>) {
  const Tag = (as ?? "span") as ElementType;
  const autoId = useId();
  const key = id ?? `${autoId}:${text}`;
  const [display, setDisplay] = useState(text);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const started = useRef(false);

  useEffect(() => {
    setDisplay(text);
    started.current = false;
  }, [text, key]);

  // Split by trigger so the viewport-only effect's dependency on `node`
  // (which updates once right after mount, via the callback ref) can't
  // re-run and tear down the immediate-trigger path's just-started job
  // before its first frame ever renders.
  useEffect(() => {
    if (trigger !== "immediate") return;
    if (hasCompleted(key) || started.current) return;
    started.current = true;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      markCompleted(key);
      return;
    }
    const cancel = runDecrypt(text, setDisplay, () => {
      setDisplay(text);
      markCompleted(key);
    });
    return () => { cancel(); };
  }, [key, text, trigger]);

  useEffect(() => {
    if (trigger !== "viewport" || !node) return;
    if (hasCompleted(key)) return;
    let cancelJob: (() => void) | undefined;
    const unwatch = watchViewport(node, (visible) => {
      if (!visible || started.current) return;
      started.current = true;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) {
        markCompleted(key);
        return;
      }
      cancelJob = runDecrypt(text, setDisplay, () => {
        setDisplay(text);
        markCompleted(key);
      });
    });
    return () => {
      unwatch();
      cancelJob?.();
    };
  }, [key, text, trigger, node]);

  return (
    <Tag ref={setNode} aria-label={text} {...rest}>
      {display}
    </Tag>
  );
}
