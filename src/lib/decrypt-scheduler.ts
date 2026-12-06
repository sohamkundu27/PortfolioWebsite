// A single shared tick loop drives every decrypt-text instance on the page,
// instead of each one running its own interval/rAF loop.
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const DURATION_MS = 1600;
const TICK_MS = 1000 / 20; // ~20 updates/sec, within the 15-24/sec target.
const ANIMATABLE = /[a-zA-Z0-9]/;

function randomChar() {
  return CHARS[Math.floor(Math.random() * CHARS.length)];
}

export function scrambledFrame(text: string, progress: number) {
  const total = text.length;
  if (total === 0) return text;
  let out = "";
  for (let i = 0; i < total; i++) {
    const ch = text[i];
    if (!ANIMATABLE.test(ch)) {
      out += ch;
      continue;
    }
    // Left-to-right reveal: each character's own threshold is spread evenly
    // across the duration so earlier characters resolve first.
    const threshold = (i + 1) / total;
    out += progress >= threshold ? ch : randomChar();
  }
  return out;
}

interface Job {
  text: string;
  start: number;
  onFrame: (value: string) => void;
  onDone: () => void;
}

const jobs = new Map<number, Job>();
let nextId = 1;
let timer: ReturnType<typeof setInterval> | null = null;

function tick() {
  const now = performance.now();
  for (const [id, job] of jobs) {
    const progress = Math.min(1, (now - job.start) / DURATION_MS);
    job.onFrame(scrambledFrame(job.text, progress));
    if (progress >= 1) {
      jobs.delete(id);
      job.onDone();
    }
  }
  if (jobs.size === 0 && timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

export function runDecrypt(text: string, onFrame: (value: string) => void, onDone: () => void) {
  const id = nextId++;
  jobs.set(id, { text, start: performance.now(), onFrame, onDone });
  if (timer === null) timer = setInterval(tick, TICK_MS);
  return () => jobs.delete(id);
}

// Keyed by a stable id (not raw text, since several instances can share the
// same text but must animate independently) so a remount -- a card flip, a
// Timeline/Pose Graph re-render, selecting a different role -- never
// replays an animation that already finished this page load.
const completed = new Set<string>();

export function hasCompleted(id: string) {
  return completed.has(id);
}

export function markCompleted(id: string) {
  completed.add(id);
}
