import { useMemo, useRef } from "react";
import type { PointerEvent } from "react";
import { PanelHeader, RoleLogo } from "./Inspector";
import { TOPICS, dateLabel, positionInTimeline, roleDates } from "./model";
import type { Replay, ReplayRole } from "./model";
import styles from "./replay.module.css";

function placeBars(replay: Replay) {
  return TOPICS.map((topic) => {
    const roles = replay.roles.filter((role) => role.topic === topic);
    return (replay.rows.get(topic) ?? []).flatMap((_, row) => {
      const bars = roles.filter((role) => role.row === row).map((role) => ({
        role,
        left: positionInTimeline(replay, role.from),
        right: positionInTimeline(replay, role.until),
      }));
      const last = bars[bars.length - 1];
      const lastAlignsEnd = 100 - last.right < (last.right - last.left) / 2;

      return bars.map((bar, index) => {
        const preceding = bars[index - 1];
        const following = bars[index + 1];
        const alignEnd = lastAlignsEnd && bar === last;
        // Split the gap when the last bar needs to borrow space from the left.
        const end = lastAlignsEnd && following === last ? (bar.right + last.left) / 2 : following?.left ?? 100;
        const space = alignEnd ? (bar.left - (preceding?.right ?? 0)) / 2 : end - bar.right;
        return { ...bar, alignEnd, space };
      });
    });
  });
}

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
  const drag = useRef<{ id: number; x: number; moved: boolean } | null>(null);
  const playhead = positionInTimeline(replay, cursor);
  const now = positionInTimeline(replay, replay.now);
  const desktopRows = TOPICS.map((topic) => Math.max(1, replay.rows.get(topic)!.length));
  const bars = useMemo(() => placeBars(replay), [replay]);

  function seekAt(clientX: number) {
    if (!plot.current) return;
    const box = plot.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
    onSeek(replay.min + ratio * (replay.max - replay.min));
  }

  function startDrag(event: PointerEvent<HTMLElement>, immediate: boolean) {
    if (event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, moved: immediate };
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
    if (drag.current.moved && event.type === "pointerup") seekAt(event.clientX);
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
            <span key={topic} className={styles.laneLabel} style={{ "--lane-rows": desktopRows[index] } as React.CSSProperties}>
              {topic}
            </span>
          ))}
        </div>
        <div className={styles.plot} ref={plot} {...dragHandlers}>
          <div className={styles.axis} aria-hidden="true">
            {replay.quarters.map((tick) => (
              <span className={styles.tickLabel} key={tick} style={{ left: `${positionInTimeline(replay, tick)}%` }}>
                {dateLabel(tick)}
              </span>
            ))}
          </div>
          <div className={styles.tickGrid} aria-hidden="true">
            {replay.quarters.map((tick) => <span key={tick} style={{ left: `${positionInTimeline(replay, tick)}%` }} />)}
          </div>
          {TOPICS.map((topic, index) => (
            <div key={topic} className={styles.lane} data-topic={topic} style={{ "--lane-rows": desktopRows[index] } as React.CSSProperties}>
              {bars[index].map(({ role, left, right, alignEnd, space }) => {
                const selected = active?.id === role.id;
                const width = right - left;
                return (
                  <div
                    key={role.id}
                    className={styles.barPosition}
                    data-active={selected}
                    data-scheduled={role.scheduled}
                    data-align-end={left > 70}
                    data-label-end={alignEnd}
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      "--bar-width": `${width}cqw`,
                      "--label-space": `${space}cqw`,
                      "--bar-row": role.row,
                    } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      className={`${styles.roleBar} focus-ring`}
                      aria-label={`${role.company}, ${role.position}, ${roleDates(role)}${role.scheduled ? ", scheduled" : ""}`}
                      aria-pressed={selected}
                      aria-controls={`replay-message-${role.id}`}
                      onClick={() => onSelect(role)}
                    >
                      <RoleLogo role={role} />
                      <span className={styles.barText}>
                        <span className={styles.barCompany}>{role.company}</span>
                        <span className={styles.barRole}>{role.position}</span>
                      </span>
                      {role.scheduled && <span className={styles.scheduled}>SCHEDULED</span>}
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
          <button
            type="button"
            className={`${styles.nowFlag} focus-ring`}
            style={{ left: `${now}%` }}
            aria-label={`Jump to NOW, ${dateLabel(replay.now)}`}
            onClick={() => onSeek(replay.now)}
          >NOW</button>
          <div className={styles.playheadLine} style={{ left: `${playhead}%` }} aria-hidden="true" />
          <button
            type="button"
            className={`${styles.playheadFlag} focus-ring`}
            style={{ left: `clamp(0px, ${playhead}%, 100% - 58px)` }}
            aria-label={`Playhead at ${dateLabel(cursor)}. Drag to scrub or use the arrow keys.`}
            onPointerDown={(event) => startDrag(event, false)}
            onClick={onPause}
          >{dateLabel(cursor)}</button>
          <div className={styles.miniScrub} onPointerDown={(event) => startDrag(event, true)}>
            <input {...scrubProps(replay, cursor, onSeek)} aria-label="Scrub the mini timeline" />
          </div>
        </div>
      </div>
    </div>
  );
}
