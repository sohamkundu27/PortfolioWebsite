"use client";

import { useEffect, useRef } from "react";
import styles from "./drone-mapping.module.css";

export function DroneMapping({ cameraMatrix }: { cameraMatrix: readonly number[] }) {
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const layer = scene.current;
    const surface = canvas.current;
    const hero = layer?.closest("section");
    if (!layer || !surface || !hero) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Below this width, the hero's identity text runs full-bleed with its own
    // near-opaque scrim (so the text stays legible), which leaves no clear
    // band for a live scene to actually be seen -- the static poster carries
    // mobile instead.
    const desktop = window.matchMedia("(min-width: 768px)");
    let engine: typeof import("./mapping-scene") | undefined;
    let pending = false;
    let disposed = false;
    let visible = false;
    let frame = 0;
    let afterPaint = 0;
    let previous: number | undefined;
    let elapsed = 0;
    const seed = Math.floor(Math.random() * 2 ** 32);
    let renderer: ReturnType<typeof import("./mapping-scene").createMappingScene> = null;
    let resized = true;

    const shouldRun = () => visible && desktop.matches && !reduce.matches && !document.hidden;

    function tick(now: number) {
      frame = 0;
      if (!shouldRun() || !engine) return;
      if (previous !== undefined) elapsed += Math.min(now - previous, 50) / 1000;
      previous = now;

      if (resized) {
        const bounds = layer!.getBoundingClientRect();
        if (bounds.width && bounds.height) {
          renderer = engine.createMappingScene(surface!, {
            width: bounds.width,
            height: bounds.height,
            compact: false,
          }, seed, cameraMatrix);
        }
        resized = false;
      }

      if (renderer) {
        renderer.render(elapsed);
        if (layer!.dataset.live !== "true") layer!.dataset.live = "true";
        frame = requestAnimationFrame(tick);
      }
    }

    function pause() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(afterPaint);
      frame = 0;
      afterPaint = 0;
      previous = undefined;
    }

    function sync() {
      if (disposed) return;
      if (!shouldRun()) {
        pause();
        if (reduce.matches || !desktop.matches) {
          layer!.dataset.live = "false";
          resized = true;
        }
        return;
      }
      if (engine) {
        if (!frame) frame = requestAnimationFrame(tick);
      } else if (!pending && !afterPaint) {
        // The poster has already painted by the time the second frame runs.
        afterPaint = requestAnimationFrame(() => {
          afterPaint = requestAnimationFrame(() => {
            afterPaint = 0;
            if (!shouldRun()) return;
            pending = true;
            import("./mapping-scene").then((loaded) => {
              engine = loaded;
              sync();
            }).catch(() => {
              // The static poster stays visible if the optional scene fails.
            }).finally(() => { pending = false; });
          });
        });
      }
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    intersection.observe(hero);
    const resize = new ResizeObserver(() => { resized = true; });
    resize.observe(layer);
    reduce.addEventListener("change", sync);
    desktop.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      disposed = true;
      pause();
      intersection.disconnect();
      resize.disconnect();
      reduce.removeEventListener("change", sync);
      desktop.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [cameraMatrix]);

  return (
    <div className={styles.layer} ref={scene} aria-hidden="true">
      <picture className={styles.poster}>
        <source media="(max-width: 767px)" srcSet="/images/drone-mapping-mobile.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/drone-mapping.webp" width="1440" height="900" alt="" />
      </picture>
      <canvas ref={canvas} className={styles.canvas} data-hero-canvas="" />
      <div className={styles.fade} />
    </div>
  );
}
