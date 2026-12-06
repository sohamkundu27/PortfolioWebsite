"use client";

import { useEffect, useRef } from "react";
import { watchMediaQuery, watchViewport } from "@/lib/animation-lifecycle";
import type { SceneQuality } from "./mapping-scene";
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
    const compact = window.matchMedia("(max-width: 767px)");
    const seed = Math.floor(Math.random() * 2 ** 32);
    let engine: typeof import("./mapping-scene") | undefined;
    let renderer: ReturnType<typeof import("./mapping-scene").createMappingScene> = null;
    let quality: SceneQuality = "full";
    let pending = false;
    let disposed = false;
    let visible = false;
    let failed = false;
    let contextLost = false;
    let resized = true;
    let frame = 0;
    let afterPaint = 0;
    let previous: number | undefined;
    let elapsed = 0;
    let count = 0;
    let drawTotal = 0;
    let intervalTotal = 0;
    let fastest = Infinity;
    let lastDrawTime = 0;

    const shouldRun = () => visible && !reduce.matches && !document.hidden && !contextLost;

    function resetSample() {
      count = 0;
      drawTotal = 0;
      intervalTotal = 0;
      fastest = Infinity;
    }

    function pause() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(afterPaint);
      frame = 0;
      afterPaint = 0;
      previous = undefined;
      resetSample();
    }

    function showPoster() {
      layer!.dataset.live = "false";
    }

    function fail(error?: unknown) {
      failed = true;
      renderer = null;
      resized = true;
      pause();
      showPoster();
      if (error) console.warn("Hero animation fell back to its static poster.", error);
    }

    function samplePerformance(interval: number, drawTime: number) {
      if (quality === "light" || interval <= 0) return;
      count++;
      drawTotal += drawTime;
      intervalTotal += interval;
      fastest = Math.min(fastest, interval);
      if (count < 45) return;

      // Compare sustained frame timing to the observed refresh cadence.
      // A steady low-refresh display alone is not evidence of an overloaded canvas.
      const slowFrames = intervalTotal / count > Math.max(23, fastest * 1.4);
      if (drawTotal / count > 8 || slowFrames) {
        quality = quality === "full" ? "balanced" : "light";
        renderer?.setQuality(quality);
      }
      resetSample();
    }

    function tick(now: number) {
      frame = 0;
      if (!shouldRun() || !engine || failed) return;
      const interval = previous === undefined ? 0 : now - previous;
      previous = now;
      elapsed += Math.min(interval, 50) / 1000;

      try {
        if (resized) {
          const { width, height } = layer!.getBoundingClientRect();
          if (width < 1 || height < 1) {
            showPoster();
            return;
          }
          renderer = engine.createMappingScene(surface!, { width, height, compact: compact.matches }, seed, cameraMatrix, quality);
          resized = false;
          resetSample();
        }

        samplePerformance(interval, lastDrawTime);
        const start = performance.now();
        if (!renderer?.render(elapsed)) {
          fail();
          return;
        }
        lastDrawTime = performance.now() - start;
        if (layer!.dataset.live !== "true") layer!.dataset.live = "true";
        if (layer!.dataset.quality !== quality) layer!.dataset.quality = quality;
        frame = requestAnimationFrame(tick);
      } catch (error) {
        fail(error);
      }
    }

    function sync() {
      if (disposed) return;
      if (!shouldRun()) {
        pause();
        if (reduce.matches || contextLost) showPoster();
        return;
      }
      if (failed) return;
      if (engine) {
        if (!frame) frame = requestAnimationFrame(tick);
      } else if (!pending && !afterPaint) {
        // Let the static poster paint before requesting the renderer.
        afterPaint = requestAnimationFrame(() => {
          afterPaint = requestAnimationFrame(() => {
            afterPaint = 0;
            if (!shouldRun()) return;
            pending = true;
            import("./mapping-scene").then((loaded) => {
              if (disposed) return;
              engine = loaded;
              sync();
            }).catch((error) => {
              if (!disposed) fail(error);
            }).finally(() => { pending = false; });
          });
        });
      }
    }

    function rebuild() {
      resized = true;
      failed = false;
      sync();
    }

    function onVisibility() {
      if (!document.hidden) failed = false;
      sync();
    }

    function onContextLost() {
      contextLost = true;
      fail();
    }

    function onContextRestored() {
      contextLost = false;
      rebuild();
    }

    const unwatchViewport = watchViewport(hero, (inView) => {
      if (inView && !visible) failed = false;
      visible = inView;
      sync();
    });
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(rebuild) : undefined;
    if (resize) resize.observe(layer);
    else window.addEventListener("resize", rebuild, { passive: true });
    const unwatchReduce = watchMediaQuery(reduce, sync);
    const unwatchCompact = watchMediaQuery(compact, rebuild);
    surface.addEventListener("contextlost", onContextLost);
    surface.addEventListener("contextrestored", onContextRestored);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onVisibility);
    sync();

    return () => {
      disposed = true;
      pause();
      unwatchViewport();
      resize?.disconnect();
      if (!resize) window.removeEventListener("resize", rebuild);
      unwatchReduce();
      unwatchCompact();
      surface.removeEventListener("contextlost", onContextLost);
      surface.removeEventListener("contextrestored", onContextRestored);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onVisibility);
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
