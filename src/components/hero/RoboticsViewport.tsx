"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { createParticleScene } from "./particle-scene";
import styles from "./robotics-hero.module.css";

const PHASES = [
  { id: "perceive", label: "Perceive", form: "Quadcopter", telemetry: "Feature tracks" },
  { id: "map", label: "Map", form: "SLAM environment", telemetry: "Loop closure" },
  { id: "plan", label: "Plan", form: "Autonomous vehicle", telemetry: "Trajectory lock" },
  { id: "act", label: "Act", form: "Robotic arm", telemetry: "Sensor fusion active" },
] as const;

const CYCLE_MS = 5100;
type ParticleScene = ReturnType<typeof createParticleScene>;

export function RoboticsViewport() {
  const stage = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const selected = useRef(0);
  const paused = useRef(false);
  const selectScene = useRef<(index: number) => void>(() => {});
  const setPlayback = useRef<() => void>(() => {});
  const [phase, setPhase] = useState(0);
  const [ready, setReady] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const select = useCallback((index: number) => {
    if (selected.current !== index) {
      selected.current = index;
      setPhase(index);
    }
    selectScene.current(index);
  }, []);

  useEffect(() => {
    const viewport = stage.current;
    const canvas = surface.current;
    const hero = viewport?.closest("section");
    if (!viewport || !canvas || !hero) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = window.matchMedia("(max-width: 767px)");
    let disposed = false;
    let visible = false;
    let loading = false;
    let unavailable = false;
    let engine: ParticleScene | null = null;
    let frame = 0;
    let scrollFrame = 0;
    let previous = 0;
    let heldFor = 0;
    let scrollPhase = -1;
    let scrollDriving = false;

    const canAnimate = () => visible && !document.hidden && !reduced.matches && !unavailable;

    function tick(now: number) {
      frame = 0;
      if (!engine || !canAnimate()) return;
      const dt = previous ? Math.min(now - previous, 50) : 0;
      previous = now;
      if (paused.current) return;
      if (!scrollDriving) {
        heldFor += dt;
        if (heldFor >= CYCLE_MS) select((selected.current + 1) % PHASES.length);
      }
      engine.render(dt / 1000);
      frame = requestAnimationFrame(tick);
    }

    function resize() {
      if (!engine || !viewport) return;
      const { clientWidth, clientHeight } = viewport;
      if (!clientWidth || !clientHeight) return;
      engine.resize(clientWidth, clientHeight);
      if (canAnimate()) engine.render(0);
    }

    function sync() {
      if (!canAnimate()) {
        cancelAnimationFrame(frame);
        frame = 0;
        previous = 0;
        return;
      }
      if (engine) {
        if (!frame && !paused.current) frame = requestAnimationFrame(tick);
      } else if (!loading) {
        loading = true;
        import("./particle-scene").then(({ createParticleScene }) => {
          if (disposed || !canAnimate()) return;
          engine = createParticleScene(canvas!, compact.matches);
          if (!engine) {
            unavailable = true;
            return;
          }
          engine.select(selected.current, true);
          resize();
          setReady(true);
        }).catch(() => {
          unavailable = true;
          setReady(false);
        }).finally(() => {
          loading = false;
          if (!disposed && engine) sync();
        });
      }
    }

    selectScene.current = (index) => {
      heldFor = 0;
      engine?.select(index, paused.current || !canAnimate());
      if (paused.current && canAnimate()) engine?.render(0);
      sync();
    };

    function updateScroll() {
      scrollFrame = 0;
      const bounds = hero!.getBoundingClientRect();
      const distance = bounds.height - window.innerHeight;
      // On desktop the hero is pinned briefly. On shorter screens, progress
      // through the same phases as the viewport moves up the page.
      const pinned = !compact.matches && window.innerHeight >= 688 && !reduced.matches;
      const progress = pinned
        ? -bounds.top / Math.max(1, distance)
        : -bounds.top / Math.max(1, viewport!.clientHeight);
      const driving = progress > 0.04;
      if (!driving && scrollDriving) {
        scrollPhase = -1;
        if (!paused.current) select(0);
        heldFor = 0;
      }
      scrollDriving = driving;
      if (!driving || paused.current) return;
      const next = Math.min(PHASES.length - 1, Math.floor(progress * PHASES.length));
      if (next !== scrollPhase) {
        scrollPhase = next;
        select(next);
      }
    }

    function onScroll() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
    }

    function onMotionPreference() {
      setReady(Boolean(engine) && !reduced.matches && !unavailable);
      sync();
      onScroll();
    }

    function onContextLost(event: Event) {
      event.preventDefault();
      unavailable = true;
      setReady(false);
      sync();
    }

    function onContextRestored() {
      unavailable = false;
      if (engine && !reduced.matches) {
        engine.select(selected.current, true);
        resize();
        setReady(true);
      }
      sync();
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" || paused.current) return;
      const bounds = viewport!.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) {
        releasePointer();
        return;
      }
      engine?.point((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    }

    const releasePointer = () => engine?.release();
    setPlayback.current = () => {
      if (paused.current) {
        engine?.release(true);
        engine?.select(selected.current, true);
        if (canAnimate()) engine?.render(0);
      }
      previous = 0;
      cancelAnimationFrame(frame);
      frame = 0;
      heldFor = 0;
      sync();
    };

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) releasePointer();
      sync();
    });
    intersection.observe(viewport);
    const observer = new ResizeObserver(() => { resize(); onScroll(); });
    observer.observe(viewport);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", onMotionPreference);
    hero.addEventListener("pointermove", onPointerMove);
    hero.addEventListener("pointerleave", releasePointer);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    updateScroll();

    return () => {
      disposed = true;
      selectScene.current = () => {};
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      intersection.disconnect();
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", onMotionPreference);
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", releasePointer);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      setPlayback.current = () => {};
      engine?.dispose();
    };
  }, [select]);

  function togglePause() {
    paused.current = !paused.current;
    setIsPaused(paused.current);
    setPlayback.current();
  }

  const active = PHASES[phase];
  return (
    <div className={styles.instrument} data-phase={active.id}>
      <div className={styles.viewport} ref={stage} data-renderer={ready ? "webgl" : "poster"}>
        <div className={styles.visual} aria-hidden="true">
          {!ready && (
            <Image
              src={`/images/robotics/${active.id}.webp`}
              alt=""
              fill
              sizes="(min-width: 1200px) 960px, 100vw"
              className={styles.poster}
              priority={phase === 0}
            />
          )}
          <canvas className={styles.canvas} ref={surface} />
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.readout}>
          <span className={styles.telemetry}>{active.form} · {active.telemetry}</span>
          <button
            type="button"
            className={`${styles.playback} focus-ring`}
            onClick={togglePause}
            aria-label={isPaused ? "Play particle animation" : "Pause particle animation"}
            hidden={!ready}
          >
            {isPaused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
            {isPaused ? "Play" : "Pause"}
          </button>
        </div>

        <div className={styles.phases} role="group" aria-label="Autonomy phase">
          {PHASES.map(({ id, label }, index) => (
            <button
              key={id}
              type="button"
              className={`${styles.phase} focus-ring`}
              aria-pressed={index === phase}
              onClick={() => select(index)}
            >
              <span aria-hidden="true">0{index + 1}</span>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
