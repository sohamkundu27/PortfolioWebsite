import { experience, person } from "@/content/site";
import type { ExperienceItem } from "@/content/site";

const TRAVEL_MS = 1200;
const DWELL_MS = 4500;
const ROLE_MS = DWELL_MS + TRAVEL_MS;

export const TOPICS = ["/research", "/industry", "/founder"] as const;
export type Topic = (typeof TOPICS)[number];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const SHORT_NAMES: Record<string, string> = {
  "wisc-auto": "Wisconsin Auto.",
  compoptics: "Comp. Optics",
  bcbs: "BCBS",
  fipet: "FiPet",
  honeywell: "Honeywell",
  wision: "WISION Lab",
  perseus: "Perseus",
};

export interface ReplayRole extends ExperienceItem {
  shortName: string;
  ordinal: number;
  from: number;
  until: number;
  topic: Topic;
  row: number;
  scheduled: boolean;
}

function parseMonth(value: string) {
  const [month, year] = value.split(" ");
  return Number(year) * 12 + MONTHS.indexOf(month);
}

function topicFor(position: string): Topic {
  if (/research/i.test(position)) return "/research";
  if (/founder/i.test(position)) return "/founder";
  return "/industry";
}

export function currentMonth(timestamp: number) {
  const [month, day, year] = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).format(timestamp).split("/").map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return year * 12 + month - 1 + (day - 1) / days;
}

export function dateLabel(month: number) {
  const whole = Math.floor(month);
  return `${Math.floor(whole / 12)}.${String(whole % 12 + 1).padStart(2, "0")}`;
}

export function identifier(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export const BAG_NAME = `${identifier(person.name)}.bag`;

export function roleDates(role: ReplayRole) {
  return `${dateLabel(role.from)} → ${role.end === "NOW" ? "NOW" : dateLabel(role.until - 1)}`;
}

export function buildReplay(now: number) {
  const rows = new Map<Topic, number[]>(TOPICS.map((topic) => [topic, []]));
  const roles = [...experience].sort((a, b) => parseMonth(a.start) - parseMonth(b.start))
    .map((item, ordinal): ReplayRole => {
      const from = parseMonth(item.start);
      const until = item.end === "NOW" ? Math.max(from, now) + 1 : parseMonth(item.end) + 1;
      const topic = topicFor(item.position);
      const laneEnds = rows.get(topic)!;
      const availableRow = laneEnds.findIndex((end) => end <= from);
      const row = availableRow === -1 ? laneEnds.length : availableRow;
      laneEnds[row] = until;

      return { ...item, shortName: SHORT_NAMES[item.id] ?? item.company, ordinal, from, until, topic, row, scheduled: from > now };
    });

  const first = roles[0].from;
  const last = Math.max(...roles.map((role) => role.until - 1));
  const min = Math.min(first, Math.floor(now));
  const max = Math.max(last + 1, Math.floor(now) + 1);
  const quarters: number[] = [];
  for (let tick = Math.ceil(min / 3) * 3; tick < max; tick += 3) quarters.push(tick);

  const beats = [...new Set(roles.filter((role) => !role.scheduled).map((role) => role.from))];
  if (beats[beats.length - 1] !== now) beats.push(now);
  const edges = roles.flatMap((left, i) => roles.slice(i + 1).flatMap((right) => {
    const tags = left.tags.filter((tag) => right.tags.includes(tag));
    return tags.length ? [{ left, right, tags }] : [];
  }));

  return { roles, rows, now, first, last, min, max, beats, quarters, edges };
}

export type Replay = ReturnType<typeof buildReplay>;

export function segmentAt(samples: number[], cursor: number) {
  let index = samples.findIndex((sample) => sample > cursor) - 1;
  if (index === -2) index = samples.length - 1;
  if (index < 0) return 0;
  const next = samples[index + 1];
  return next === undefined ? index : index + (cursor - samples[index]) / (next - samples[index]);
}

export function playbackTimeAtCursor(beats: number[], cursor: number) {
  const segment = segmentAt(beats, cursor);
  const index = Math.floor(segment);
  const progress = segment - index;
  if (progress === 0) return index * ROLE_MS;

  // Undo the travel easing so playback can start at the exact scrubbed date.
  const travel = Math.acos(1 - 2 * progress) / Math.PI;
  return index * ROLE_MS + DWELL_MS + travel * TRAVEL_MS;
}

export function samplePlayback(beats: number[], elapsed: number) {
  const index = Math.floor(elapsed / ROLE_MS);
  if (index >= beats.length - 1) return { cursor: beats[beats.length - 1], done: true };

  const travel = Math.max(0, (elapsed % ROLE_MS - DWELL_MS) / TRAVEL_MS);
  const eased = (1 - Math.cos(Math.PI * travel)) / 2;
  return { cursor: beats[index] + (beats[index + 1] - beats[index]) * eased, done: false };
}

export function positionInTimeline(replay: Replay, cursor: number) {
  return 100 * (cursor - replay.min) / (replay.max - replay.min);
}
