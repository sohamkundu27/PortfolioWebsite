import { analyticsClick, analyticsElement, contentProperties, trackInteraction } from "@/lib/analytics";
import { useRef } from "react";
import type { PointerEvent } from "react";
import { DecryptText } from "@/components/ui/decrypt-text";
import { PanelHeader, RoleLogo } from "./Inspector";
import { TOPICS, dateLabel, positionInTimeline, roleDates } from "./model";
import type { Replay, ReplayRole } from "./model";
import styles from "./replay.module.css";

function scrubProps(replay: Replay, cursor: number, onSeek: (date: number) => void) {
  return {
    type: "range",
    min: replay.min,
    max: replay.max,
    step: "any",
    value: cursor,
    "aria-valuetext": dateLabel(cursor),
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onSeek(event.currentTarget.valueAsNumber),
  } as const;
}

export function Scrubber({ replay, cursor, onSeek }: {
  replay: Replay;
  cursor: number;
  onSeek: (date: number) => void;
}) {
  return (
    <input
      {...scrubProps(replay, cursor, onSeek)}
      aria-label="Scrub replay"
      data-analytics-scrub={analyticsClick("replay.scrubber", "Scrub replay", "range", "mission_replay", "scrub")}
      data-analytics-now={replay.now}
      className={`${styles.scrubber} focus-ring`}
      style={{ "--progress": `${positionInTimeline(replay, cursor)}%` } as React.CSSProperties}
    />
  );
}

export function Timeline({ replay, cursor, active, onSelect, onSeek, onPause }: {
  replay: Replay;
  cursor: number;
  active: ReplayRole | undefined;
  onSelect: (role: ReplayRole) => void;
  onSeek: (date: number) => void;
  onPause: () => void;
}) {
  const plot = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; moved: boolean; mini: boolean } | null>(null);
  const playhead = positionInTimeline(replay, cursor);
  const now = positionInTimeline(replay, replay.now);
  const desktopRows = TOPICS.map((topic) => Math.max(1, replay.rows.get(topic)!.length));

  function seekAt(clientX: number) {
    if (!plot.current) return;
    const box = plot.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
    const date = replay.min + ratio * (replay.max - replay.min);
    onSeek(date);
    return Math.floor(date) === Math.floor(replay.now);
  }

  function startDrag(event: PointerEvent<HTMLElement>, immediate: boolean) {
    if (event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, moved: immediate, mini: immediate };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (immediate) seekAt(event.clientX);
    else onPause();
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const pointer = drag.current;
    if (!pointer || pointer.id !== event.pointerId) return;
    if (!pointer.moved && Math.abs(event.clientX - pointer.x) < 3) return;
    pointer.moved = true;
    seekAt(event.clientX);
  }

  function finishDrag(event: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== event.pointerId) return;
    if (event.type === "pointerup") {
      if (drag.current.moved) {
        const reached_now = seekAt(event.clientX) ?? false;
        trackInteraction(drag.current.mini
          ? analyticsElement("replay.timeline.mini-scrubber", "Scrub mini timeline", "range", "mission_replay", "scrub", { reached_now })
          : analyticsElement("replay.timeline.playhead", "Timeline playhead", "button", "mission_replay", "scrub", { reached_now }),
        "gesture");
      } else {
        trackInteraction(analyticsElement("replay.timeline.playhead", "Timeline playhead", "button", "mission_replay", "pause"));
      }
    }
    drag.current = null;
  }

  const dragHandlers = {
    onPointerMove: moveDrag,
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag,
    onLostPointerCapture: finishDrag,
  };

  return (
    <div className={`corner-frame ${styles.panel} ${styles.timeline}`}>
      <PanelHeader title="/timeline" live>
        <span className={styles.timelineMeta}>QUARTERLY · {TOPICS.length} TOPICS</span>
      </PanelHeader>
      <div className={styles.timelineBody}>
        <div className={styles.laneLabels} aria-hidden="true">
          <span className={styles.axisName}>TOPIC</span>
          {TOPICS.map((topic, index) => (
            <span key={topic} className={styles.laneLabel} data-topic={topic} style={{ "--lane-rows": desktopRows[index] } as React.CSSProperties}>
              {topic}
            </span>
          ))}
        </div>
        <div className={styles.plot} ref={plot} {...dragHandlers}>
          <div className={styles.axis} aria-hidden="true">
            {replay.quarters.map((tick) => (
              <span className={styles.tickLabel} key={tick} style={{ left: `${positionInTimeline(replay, tick)}%` }}>
                {dateLabel(tick, "short").replace(" ", "\n")}
              </span>
            ))}
          </div>
          <div className={styles.tickGrid} aria-hidden="true">
            {replay.quarters.map((tick) => <span key={tick} style={{ left: `${positionInTimeline(replay, tick)}%` }} />)}
          </div>
          {TOPICS.map((topic, index) => (
            <div key={topic} className={styles.lane} data-topic={topic} style={{ "--lane-rows": desktopRows[index] } as React.CSSProperties}>
              {replay.roles.filter((role) => role.topic === topic).map((role) => {
                const selected = active?.id === role.id;
                const left = positionInTimeline(replay, role.from);
                const width = positionInTimeline(replay, role.until) - left;
                return (
                  <div
                    key={role.id}
                    className={styles.barPosition}
                    data-active={selected}
                    data-scheduled={role.scheduled}
                    data-align-end={left > 70}
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      "--bar-row": role.row,
                    } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      className={`${styles.roleBar} focus-ring`}
                      aria-label={`${role.company}, ${role.position}, ${roleDates(role)}${role.scheduled ? ", scheduled" : ""}`}
                      aria-pressed={selected}
                      aria-controls={`replay-message-${role.id}`}
                      data-analytics-click={analyticsClick(`experience.timeline.${role.id}`, `${role.company} timeline entry`, "button", "experience", "select",
                        contentProperties("experience", role.id, role.company))}
                      onClick={() => onSelect(role)}
                    >
                      <span className={styles.barMeta}>
                        <RoleLogo role={role} />
                        {role.scheduled && <span className={styles.scheduled}>SCHEDULED</span>}
                      </span>
                      <span className={styles.barText}>
                        <DecryptText as="span" className={styles.barCompany} text={role.company} id={`timeline-company-${role.id}`} />
                        <DecryptText as="span" className={styles.barRole} text={role.position} id={`timeline-position-${role.id}`} />
                      </span>
                    </button>
                    <div className={styles.miniBar} aria-hidden="true" />
                    <div className={styles.barTooltip} aria-hidden="true">
                      <strong>{role.company}</strong>
                      <span>{role.position}</span>
                      <span>{roleDates(role)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          <div className={styles.nowLine} style={{ left: `${now}%` }} aria-hidden="true" />
          <div className={styles.playheadLine} style={{ left: `${playhead}%` }} aria-hidden="true" />
          <button
            type="button"
            className={`${styles.playheadFlag} focus-ring`}
            style={{ left: `clamp(0px, ${playhead}%, 100% - var(--playhead-width))` }}
            aria-label={`Playhead at ${dateLabel(cursor)}. Drag to scrub or use the arrow keys.`}
            onPointerDown={(event) => startDrag(event, false)}
            onClick={(event) => {
              if (event.detail === 0) trackInteraction(analyticsElement("replay.timeline.playhead", "Timeline playhead", "button", "mission_replay", "pause"));
              onPause();
            }}
          >{dateLabel(cursor)}</button>
          <div className={styles.miniScrub} onPointerDown={(event) => startDrag(event, true)}>
            <input {...scrubProps(replay, cursor, onSeek)} aria-label="Scrub the mini timeline" data-analytics-keyboard-scrub={analyticsClick("replay.timeline.mini-scrubber", "Scrub mini timeline", "range", "mission_replay", "scrub")} data-analytics-now={replay.now} />
          </div>
        </div>
      </div>
    </div>
  );
}
