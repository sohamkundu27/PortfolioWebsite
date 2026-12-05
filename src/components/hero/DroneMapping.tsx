"use client";

import { useEffect, useRef } from "react";
import styles from "./drone-mapping.module.css";

const LEGEND = ["PERCEIVE", "MAP", "PLAN", "ACT"];
const TOTAL_WAYPOINTS = 4;

export function DroneMapping({ cameraMatrix }: { cameraMatrix: readonly number[] }) {
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = scene.current;
    const surface = canvas.current;
    const legend = hud.current;
    const hero = layer?.closest("section");
    if (!layer || !surface || !legend || !hero) return;

    const foreground = [...hero.querySelectorAll<HTMLElement>("[data-hero-foreground]")];
    const desktop = window.matchMedia("(min-width: 768px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let engine: typeof import("./mapping-scene") | undefined;
    let pending = false;
    let disposed = false;
    let visible = false;
    let frame = 0;
    let afterPaint = 0;
    let previous: number | undefined;
    let elapsed = 0;
    let seed = Math.floor(Math.random() * 2 ** 32);
    let renderer: ReturnType<typeof import("./mapping-scene").createMappingScene> = null;
    let resized = true;

    const shouldRun = () => visible && desktop.matches && !reduce.matches && !document.hidden;

    function tick(now: number) {
      frame = 0;
      if (!shouldRun() || !engine) return;
      if (previous !== undefined) elapsed += (now - previous) / 1000;
      previous = now;

      if (elapsed >= engine.LOOP) {
        elapsed %= engine.LOOP;
        seed = (seed + 2654435761) >>> 0;
        resized = true;
      }

      if (resized) {
        const bounds = hero!.getBoundingClientRect();
        const pad = 16;
        const exclude = foreground.map((element) => {
          const r = element.getBoundingClientRect();
          return { left: r.left - bounds.left - pad, top: r.top - bounds.top - pad, right: r.right - bounds.left + pad, bottom: r.bottom - bounds.top + pad };
        });
        renderer = engine.createMappingScene(surface!, {
          width: bounds.width,
          height: bounds.height,
          exclude,
        }, seed, cameraMatrix);
        resized = false;
      }

      if (renderer) {
        const result = renderer.render(elapsed);
        if (layer!.dataset.live !== "true") layer!.dataset.live = "true";
        if (legend!.dataset.phase !== String(result.phase)) legend!.dataset.phase = String(result.phase);
        legend!.style.setProperty("--drone-x", `${result.drone.x}px`);
        legend!.style.setProperty("--drone-y", `${result.drone.y}px`);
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
        if (!desktop.matches || reduce.matches) {
          layer!.dataset.live = "false";
          legend!.dataset.phase = "2";
          legend!.style.removeProperty("--drone-x");
          legend!.style.removeProperty("--drone-y");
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
    resize.observe(hero);
    foreground.forEach((element) => resize.observe(element));
    desktop.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      disposed = true;
      pause();
      intersection.disconnect();
      resize.disconnect();
      desktop.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [cameraMatrix]);

  return (
    <>
      <div ref={scene} className={styles.scene} aria-hidden="true">
        <picture className={styles.poster}>
          <source media="(max-width: 767px)" srcSet="/images/drone-mapping-mobile.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/drone-mapping.webp" width="1440" height="900" alt="" />
        </picture>
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" data-hero-canvas="" />
      </div>
      <div className={styles.fade} aria-hidden="true" />
      <div className={styles.hud} ref={hud} data-phase="2" aria-hidden="true">
        <div className={styles.legend}>
          <span>DRONE</span>
          {LEGEND.map((label, index) => <span key={label} data-step={index}>0{index + 1} {label}</span>)}
        </div>
      </div>
    </>
  );
}
