import { analyticsClick, contentProperties } from "@/lib/analytics";
import { DecryptText } from "@/components/ui/decrypt-text";
import { PanelHeader } from "./Inspector";
import { segmentAt } from "./model";
import type { Replay, ReplayRole } from "./model";
import styles from "./replay.module.css";

const WIDTH = 640;
const HEIGHT = 310;
const GRAPH_Y = [205, 148, 168, 97, 143, 89, 117];
const LABEL_WIDTH = 192;
const LABEL_HEIGHT = 54;
const LABEL_GAP = 19;
type Point = { x: number; y: number };

function controlPoints(points: Point[], index: number) {
  const start = points[index];
  const end = points[index + 1];
  const prev = points[index - 1] ?? start;
  const next = points[index + 2] ?? end;
  return [
    start,
    { x: start.x + (end.x - prev.x) / 6, y: start.y + (end.y - prev.y) / 6 },
    { x: end.x - (next.x - start.x) / 6, y: end.y - (next.y - start.y) / 6 },
    end,
  ];
}

function markerAt(points: Point[], progress: number) {
  const index = Math.min(Math.floor(progress), points.length - 2);
  const t = progress - index;
  const u = 1 - t;
  const [a, b, c, d] = controlPoints(points, index);
  const x = u ** 3 * a.x + 3 * u ** 2 * t * b.x + 3 * u * t ** 2 * c.x + t ** 3 * d.x;
  const y = u ** 3 * a.y + 3 * u ** 2 * t * b.y + 3 * u * t ** 2 * c.y + t ** 3 * d.y;
  const dx = u ** 2 * (b.x - a.x) + 2 * u * t * (c.x - b.x) + t ** 2 * (d.x - c.x);
  const dy = u ** 2 * (b.y - a.y) + 2 * u * t * (c.y - b.y) + t ** 2 * (d.y - c.y);
  return { x, y, angle: Math.atan2(dy, dx) * 180 / Math.PI };
}

export function PoseGraph({ replay, cursor, active, onSelect }: {
  replay: Replay;
  cursor: number;
  active: ReplayRole | undefined;
  onSelect: (role: ReplayRole) => void;
}) {
  const points = replay.roles.map((_, index) => ({
    x: 69 + index * (502 / Math.max(1, replay.roles.length - 1)),
    y: GRAPH_Y[index % GRAPH_Y.length],
  }));
  const path = points.slice(0, -1).map((_, index) => {
    const [a, b, c, d] = controlPoints(points, index);
    return `${index === 0 ? `M${a.x} ${a.y} ` : ""}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`;
  }).join(" ");
  const marker = points.length > 1
    ? markerAt(points, segmentAt(replay.roles.map((role) => role.from), cursor))
    : { ...points[0], angle: 0 };

  return (
    <div className={`corner-frame ${styles.panel} ${styles.graph}`}>
      <PanelHeader title="/pose_graph">
        <span>{replay.roles.length} NODES</span>
      </PanelHeader>
      <div className={styles.graphBody}>
        <div className={styles.graphPlot}>
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={styles.graphSvg} aria-hidden="true">
            <defs>
              <pattern id="replay-pose-grid" width="22" height="22" patternUnits="userSpaceOnUse">
                <path d="M22 0H0V22" fill="none" stroke="var(--hairline)" strokeWidth="1" />
              </pattern>
            </defs>
            <path d="M34 18H606V266H34Z" fill="url(#replay-pose-grid)" />
            <path d="M34 18V266H606" className={styles.graphAxis} />
            {[46, 90, 134, 178, 222, 266].map((y) => <path key={y} d={`M29 ${y}H34`} className={styles.graphAxis} />)}
            <path d={path} className={styles.graphPath} />
            {replay.roles.map((role, index) => {
              const { x, y } = points[index];
              const selected = active?.id === role.id;
              const above = index % 2 === 1;
              return (
                <g key={role.id} className={styles.node} data-active={selected} data-scheduled={role.scheduled}>
                  <path d={`M${x} 266v5`} className={styles.graphAxis} />
                  <text x={x} y="290" textAnchor="middle" className={styles.graphTick}>{String(index + 1).padStart(2, "0")}</text>
                  <ellipse cx={x} cy={y} rx="23" ry="13" transform={`rotate(-21 ${x} ${y})`} className={styles.uncertainty} />
                  {selected && <circle cx={x} cy={y} r="13" className={styles.nodePulse} />}
                  <circle cx={x} cy={y} r="5" className={styles.nodeCenter} />
                  <foreignObject
                    x={Math.max(0, Math.min(x - LABEL_WIDTH / 2, WIDTH - LABEL_WIDTH))}
                    y={above ? y - LABEL_GAP - LABEL_HEIGHT : y + LABEL_GAP}
                    width={LABEL_WIDTH}
                    height={LABEL_HEIGHT}
                  >
                    <div className={styles.nodeLabelSlot} data-above={above}>
                      <DecryptText as="span" className={styles.nodeLabel} text={role.company} id={`posegraph-company-${role.id}`} />
                    </div>
                  </foreignObject>
                </g>
              );
            })}
            <path
              d="M11 0L-8 6L-4 0L-8 -6Z"
              transform={`translate(${marker.x} ${marker.y}) rotate(${marker.angle})`}
              className={styles.robot}
            />
          </svg>
          {replay.roles.map((role, index) => (
            <button
              key={role.id}
              type="button"
              className={`${styles.nodeButton} focus-ring`}
              style={{ left: `${points[index].x / WIDTH * 100}%`, top: `${points[index].y / HEIGHT * 100}%` }}
              aria-label={`Jump to ${role.company} node`}
              aria-pressed={active?.id === role.id}
              data-analytics-click={analyticsClick(`experience.pose-graph.${role.id}`, `${role.company} pose graph node`, "button", "experience", "select",
                contentProperties("experience", role.id, role.company))}
              onClick={() => onSelect(role)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
