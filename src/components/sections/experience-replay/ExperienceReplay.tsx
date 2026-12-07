"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { analyticsClick, analyticsElement, contentProperties, trackInteraction, trackReplayCompletion } from "@/lib/analytics";
import { watchMediaQuery, watchViewport } from "@/lib/animation-lifecycle";
import { SectionLabel } from "@/components/ui/section-label";
import { Inspector } from "./Inspector";
import { PoseGraph } from "./PoseGraph";
import { Scrubber, Timeline } from "./Timeline";
import { BAG_NAME, TOPICS, buildReplay, currentMonth, dateLabel, playbackTimeAtCursor, samplePlayback } from "./model";
import type { ReplayRole } from "./model";
import styles from "./replay.module.css";

const SPEEDS = [1, 2, 4] as const;
const BASE_PLAYBACK_RATE = 0.5;
const REDUCE_MOTION = "(prefers-reduced-motion: reduce)";

function roleIndexAtCursor(roles: ReplayRole[], cursor: number) {
  for (let index = roles.length - 1; index >= 0; index--) {
    if (roles[index].from <= cursor) return index;
  }
  return -1;
}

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
  const [inView, setInView] = useState(false);
  const active = replay.roles[roleIndexAtCursor(replay.roles, cursor)];
  const atNow = cursor === replay.now;
  const readout = `${dateLabel(cursor)}${atNow ? " · NOW" : ""}`;

  const moveCursor = useCallback((date: number) => {
    cursorRef.current = date;
    setCursor(date);
  }, []);

  const pause = useCallback(() => {
    setPlaying(false);
  }, []);

  const seek = useCallback((date: number) => {
    pause();
    playbackTime.current = null;
    moveCursor(Math.max(replay.min, Math.min(replay.max - 0.001, date)));
  }, [moveCursor, pause, replay.max, replay.min]);

  const selectRole = useCallback((role: ReplayRole) => seek(role.from), [seek]);

  const step = useCallback((direction: -1 | 1, method: "click" | "shortcut" = "click") => {
    const index = roleIndexAtCursor(replay.roles, cursorRef.current);
    const next = replay.roles[index + direction];
    const action = direction < 0 ? "previous" : "next";
    trackInteraction(analyticsElement(
      `replay.${action}`, direction < 0 ? "Previous role" : "Next role", "button", "mission_replay", action,
      { changed: Boolean(next), ...(next ? contentProperties("experience", next.id, next.company) : {}) },
    ), method);
    if (next) selectRole(next);
    else pause();
  }, [pause, replay.roles, selectRole]);

  const togglePlay = useCallback((method: "click" | "shortcut" = "click") => {
    const restarting = cursorRef.current >= replay.now;
    trackInteraction(analyticsElement("replay.playback", "Play / pause replay", "button", "mission_replay",
      playing ? "pause" : restarting ? "restart" : "play", { playback_speed: speed }), method);
    if (playing) {
      pause();
      return;
    }
    if (replay.beats.length < 2) return;
    if (restarting) {
      playbackTime.current = null;
      moveCursor(replay.beats[0]);
    }
    setPlaying(true);
  }, [moveCursor, pause, playing, replay.beats, replay.now, speed]);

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
      if (media.matches) pause();
    }
    syncPreference();
    return watchMediaQuery(media, syncPreference);
  }, [pause]);

  useEffect(() => {
    if (!section.current) return;
    return watchViewport(section.current, setInView);
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    const beats = replay.beats;
    const initialElapsed = playbackTime.current?.beats === beats
      ? playbackTime.current.elapsed
      : playbackTimeAtCursor(beats, cursorRef.current);
    const position = { beats, elapsed: initialElapsed };
    playbackTime.current = position;
    let previous: number | undefined;
    let frame = 0;

    function tick(time: number) {
      frame = 0;
      if (document.hidden) return;
      if (previous !== undefined) position.elapsed += (time - previous) * BASE_PLAYBACK_RATE * speed;
      previous = time;
      const { cursor: date, done } = samplePlayback(beats, position.elapsed);
      if (date !== cursorRef.current) moveCursor(date);
      if (done) {
        trackReplayCompletion(speed);
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    }

    function syncVisibility() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = undefined;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [inView, moveCursor, playing, replay.beats, speed]);

  const handlePlaybackKey = useCallback((event: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "preventDefault">) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1, "shortcut");
    } else if (event.key === " ") {
      event.preventDefault();
      togglePlay("shortcut");
    }
  }, [step, togglePlay]);

  useEffect(() => {
    function onPageKey(event: globalThis.KeyboardEvent) {
      if (inView && event.target === document.body) handlePlaybackKey(event);
    }
    window.addEventListener("keydown", onPageKey);
    return () => window.removeEventListener("keydown", onPageKey);
  }, [handlePlaybackKey, inView]);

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
          <SectionLabel id="experience-title" label="Experience" />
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
              <button type="button" className={`${styles.play} focus-ring`} aria-label={playing ? "Pause replay" : atNow ? "Replay from start" : "Play replay"} onClick={() => togglePlay()}>
                {playing ? <Pause size={16} aria-hidden="true" /> : atNow ? <RotateCcw size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              </button>
              <button type="button" className="focus-ring" aria-label="Next role" onClick={() => step(1)} disabled={active?.ordinal === replay.roles.length - 1}>
                <SkipForward size={15} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.speeds} role="group" aria-label="Playback speed">
              {SPEEDS.map((value) => (
                <button type="button" key={value} data-analytics-click={analyticsClick(`replay.speed.${value}`, `Playback speed ${value}×`, "button", "mission_replay", "speed", { playback_speed: value })} className="focus-ring" aria-pressed={speed === value} onClick={() => setSpeed(value)}>{value}×</button>
              ))}
            </div>
            <Scrubber replay={replay} cursor={cursor} onSeek={seek} />
            <div className={styles.readout}>
              <span className={styles.readoutDate} data-date={dateLabel(cursor)} data-at-now={atNow}>{readout}</span>
              <span>{active?.topic}</span>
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
