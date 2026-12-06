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

    function fail(reason: string, error?: unknown) {
      failed = true;
      renderer = null;
      resized = true;
      pause();
      showPoster();
      // Always log something, even without a thrown error -- a render
      // that merely returns false (e.g. a lost context) previously failed
      // silently, making a frozen poster undiagnosable from the console.
      console.warn(`Hero animation fell back to its static poster: ${reason}.`, error ?? "");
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
        if (!renderer) {
          fail("createMappingScene returned null (missing Path2D or 2D context)");
          return;
        }
        if (!renderer.render(elapsed)) {
          fail("render() returned false (context lost mid-frame)");
          return;
        }
        lastDrawTime = performance.now() - start;
        if (layer!.dataset.live !== "true") layer!.dataset.live = "true";
        if (layer!.dataset.quality !== quality) layer!.dataset.quality = quality;
        frame = requestAnimationFrame(tick);
      } catch (error) {
        fail("tick() threw", error);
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
              if (!disposed) fail("dynamic import of mapping-scene failed", error);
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
      fail("contextlost event fired");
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

    // Backstop: IntersectionObserver is expected to report an element that's
    // already on screen almost immediately, but if it never does (or fires
    // late) the hero would otherwise never leave the poster. Re-check the
    // geometry directly after a short delay and force visibility if the
    // observer appears to have missed it.
    const visibilityBackstop = window.setTimeout(() => {
      if (disposed || visible) return;
      const rect = hero!.getBoundingClientRect();
      const geometricallyVisible = rect.bottom > 0 && rect.top < window.innerHeight;
      if (geometricallyVisible) {
        visible = true;
        sync();
      }
    }, 800);

    // Diagnostic: report exactly why the canvas never went live, instead of
    // silently leaving a frozen poster with no way to tell reduced-motion,
    // tab-visibility, viewport, or a render failure apart from the console.
    const diagnosticTimer = window.setTimeout(() => {
      if (disposed || layer!.dataset.live === "true") return;
      console.warn("Hero animation is showing the static poster.", {
        prefersReducedMotion: reduce.matches,
        documentHidden: document.hidden,
        detectedVisible: visible,
        contextLost,
        failed,
      });
    }, 3000);

    return () => {
      disposed = true;
      pause();
      window.clearTimeout(visibilityBackstop);
      window.clearTimeout(diagnosticTimer);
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
