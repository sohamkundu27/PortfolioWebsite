"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { SectionLabel } from "@/components/ui/section-label";
import { Inspector } from "./Inspector";
import { PoseGraph } from "./PoseGraph";
import { Scrubber, Timeline } from "./Timeline";
import { BAG_NAME, TOPICS, buildReplay, currentMonth, dateLabel, playbackTimeAtCursor, samplePlayback } from "./model";
import type { ReplayRole } from "./model";
import styles from "./replay.module.css";

const SPEEDS = [1, 2, 4] as const;
const REDUCE_MOTION = "(prefers-reduced-motion: reduce)";

export function ExperienceReplay({ initialNow }: { initialNow: number }) {
  const [now, setNow] = useState(initialNow);
  const replay = useMemo(() => buildReplay(now), [now]);
  const [cursor, setCursor] = useState(replay.min);
  const [playing, setPlaying] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const section = useRef<HTMLElement>(null);
  const cursorRef = useRef(cursor);
  // The cursor stays still during a dwell, so store playback time separately.
  const playbackTime = useRef<{ beats: number[]; elapsed: number } | null>(null);
  const hasStarted = useRef(false);
  const inView = useRef(false);
  const active = replay.roles.findLast((role) => role.from <= cursor);
  const atNow = cursor === replay.now;
  const readout = `${dateLabel(cursor)}${atNow ? " · NOW" : ""}`;

  const moveCursor = useCallback((date: number) => {
    cursorRef.current = date;
    setCursor(date);
  }, []);

  const pause = useCallback(() => {
    hasStarted.current = true;
    setPlaying(false);
  }, []);

  const seek = useCallback((date: number) => {
    pause();
    playbackTime.current = null;
    moveCursor(Math.max(replay.min, Math.min(replay.max - 0.001, date)));
  }, [moveCursor, pause, replay.max, replay.min]);

  const selectRole = useCallback((role: ReplayRole) => seek(role.from), [seek]);

  const step = useCallback((direction: -1 | 1) => {
    const index = replay.roles.findLastIndex((role) => role.from <= cursorRef.current);
    const next = replay.roles[index + direction];
    if (next) {
      document.dispatchEvent(new CustomEvent("portfolio-replay-action", { detail: direction < 0 ? "replay_previous" : "replay_next" }));
      selectRole(next);
    } else pause();
  }, [pause, replay.roles, selectRole]);

  const togglePlay = useCallback(() => {
    if (playing) {
      document.dispatchEvent(new CustomEvent("portfolio-replay-action", { detail: "replay_pause" }));
      pause();
      return;
    }
    hasStarted.current = true;
    if (replay.beats.length < 2) return;
    const restarting = cursorRef.current >= replay.now;
    document.dispatchEvent(new CustomEvent("portfolio-replay-action", { detail: restarting ? "replay_restart" : "replay_play" }));
    if (restarting) {
      playbackTime.current = null;
      moveCursor(replay.beats[0]);
    }
    setPlaying(true);
  }, [moveCursor, pause, playing, replay.beats, replay.now]);

  useEffect(() => {
    function refreshDate() {
      setNow(currentMonth(Date.now()));
    }
    refreshDate();
    const timer = window.setInterval(refreshDate, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const media = window.matchMedia(REDUCE_MOTION);
    function syncPreference() {
      setReduceMotion(media.matches);
      if (media.matches) {
        pause();
        moveCursor(replay.now);
      }
    }
    syncPreference();
    media.addEventListener("change", syncPreference);
    return () => media.removeEventListener("change", syncPreference);
  }, [moveCursor, pause, replay.now]);

  useEffect(() => {
    if (!section.current) return;
    const media = window.matchMedia(REDUCE_MOTION);
    const observer = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      if (!inView.current || hasStarted.current || media.matches || replay.beats.length < 2) return;
      hasStarted.current = true;
      moveCursor(replay.beats[0]);
      setPlaying(true);
    }, { threshold: 0.5 });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [moveCursor, replay.beats]);

  useEffect(() => {
    if (!playing) return;
    const beats = replay.beats;
    const initialElapsed = playbackTime.current?.beats === beats
      ? playbackTime.current.elapsed
      : playbackTimeAtCursor(beats, cursorRef.current);
    const position = { beats, elapsed: initialElapsed };
    playbackTime.current = position;
    let started: number | undefined;
    let frame: number;

    function tick(time: number) {
      started ??= time;
      position.elapsed = initialElapsed + (time - started) * speed;
      const { cursor: date, done } = samplePlayback(beats, position.elapsed);
      if (date !== cursorRef.current) moveCursor(date);
      if (done) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moveCursor, playing, replay.beats, speed]);

  const handlePlaybackKey = useCallback((event: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "preventDefault">) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.key === " ") {
      event.preventDefault();
      togglePlay();
    }
  }, [step, togglePlay]);

  useEffect(() => {
    function onPageKey(event: globalThis.KeyboardEvent) {
      if (inView.current && event.target === document.body) handlePlaybackKey(event);
    }
    window.addEventListener("keydown", onPageKey);
    return () => window.removeEventListener("keydown", onPageKey);
  }, [handlePlaybackKey]);

  function onReplayKey(event: KeyboardEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (event.key === " ") {
      const control = target.closest("button, a, summary");
      const selectedRole = control?.matches("[aria-pressed='true'], [aria-expanded='true']")
        && !control.closest(`.${styles.playback}`);
      if (control && !selectedRole) return;
    }
    handlePlaybackKey(event);
  }

  return (
    <section id="experience" aria-labelledby="experience-title" ref={section} className={styles.section} onKeyDown={onReplayKey}>
      <div className="max-w-content mx-auto px-5 sm:px-8">
        <header className={styles.header}>
          <SectionLabel id="experience-title" index="01" label="Experience" />
          <p>
            <span>{BAG_NAME} ·</span>
            <span>{dateLabel(replay.first)} → {dateLabel(replay.last)} ·</span>
            <span>{replay.roles.length} msgs · {TOPICS.length} topics</span>
          </p>
        </header>

        <div className={styles.dashboard}>
          <div className={`corner-frame ${styles.panel} ${styles.playback}`} role="group" aria-label="Experience playback">
            <div className={styles.transport}>
              <button type="button" className="focus-ring" aria-label="Previous role" onClick={() => step(-1)} disabled={!active || active.ordinal === 0}>
                <SkipBack size={15} aria-hidden="true" />
              </button>
              <button type="button" className={`${styles.play} focus-ring`} aria-label={playing ? "Pause replay" : atNow ? "Replay from start" : "Play replay"} onClick={togglePlay}>
                {playing ? <Pause size={16} aria-hidden="true" /> : atNow ? <RotateCcw size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              </button>
              <button type="button" className="focus-ring" aria-label="Next role" onClick={() => step(1)} disabled={active?.ordinal === replay.roles.length - 1}>
                <SkipForward size={15} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.speeds} role="group" aria-label="Playback speed">
              {SPEEDS.map((value) => (
                <button type="button" key={value} data-analytics-click={`replay_speed_${value}`} className="focus-ring" aria-pressed={speed === value} onClick={() => setSpeed(value)}>{value}×</button>
              ))}
            </div>
            <Scrubber replay={replay} cursor={cursor} onSeek={seek} />
            <div className={styles.readout}>
              <span className={styles.readoutDate} data-date={dateLabel(cursor)} data-at-now={atNow}>{readout}</span>
              <span>{active?.topic ?? "—"}</span>
              <button type="button" className={`${styles.mobileNow} focus-ring`} aria-label="Jump to NOW" data-analytics-click="replay_jump_now" onClick={() => seek(replay.now)}>NOW</button>
            </div>
          </div>

          <Timeline replay={replay} cursor={cursor} active={active} onSelect={selectRole} onSeek={seek} onPause={pause} />

          <div className={styles.details}>
            <Inspector roles={replay.roles} active={active} reduceMotion={reduceMotion} onSelect={selectRole} />
            <PoseGraph replay={replay} cursor={cursor} active={active} onSelect={selectRole} />
          </div>
        </div>
      </div>
    </section>
  );
}
