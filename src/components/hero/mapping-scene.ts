const DURATION = { launch: 0.65, perceive: 1.5, map: 1.5, plan: 1, act: 2.35, land: 0.55, reset: 1.4 };
const STOP = DURATION.perceive + DURATION.map + DURATION.plan + DURATION.act;
const POINTS = 4;
const LAND_AT = DURATION.launch + STOP * POINTS;
const COMPLETE_AT = LAND_AT + DURATION.land;
export const LOOP = COMPLETE_AT + DURATION.reset;
export const POSTER_SEED = 724031;
const GRID = 9;
const DIAGONAL = 9;
// Half-extents (world units) of the nadir camera's footprint rectangle.
const FOOT = { x: 1.9, z: 1.45 };
const FOOT_MOVING = { x: FOOT.x * 0.73, z: FOOT.z * 0.73 };
const SWEEP_REACH = Math.hypot(FOOT.x, FOOT.z) * 1.15;
const SWEEP_COS = 0.72;
const LOST_FADE = 0.5;
const WORLD_MAX_HEIGHT = 1.95;
const FLIGHT_HEIGHT = 0.37;
const TAU = 2 * Math.PI;
const BLUE = "#3d8bff";
const INK = "#e8e6e1";
const MUTED = "#8b9096";
const GRID_COLOR = "#1f2327";
const BG = "#0a0b0c";

type Ground = { x: number; z: number };
type Screen = { x: number; y: number };
type Route = Ground[];
type Building = Ground & { w: number; d: number; h: number; dots: number[][]; mappedAt: number };
type Car = { route: Route; pace: number; offset: number; label: string };
// The caption's exact wording lives in DroneMapping.tsx; this only carries
// the step and the live numbers it needs to fill in the sentence.
export type Step =
  | { kind: "perceive"; cars: number }
  | { kind: "map"; mapped: number }
  | { kind: "plan"; destination: number | null }
  | { kind: "act"; destination: number }
  | { kind: "return" }
  | { kind: "reset" };
type Status = { phase: number; step: Step; drone: Screen };
export type Rect = { left: number; top: number; right: number; bottom: number };
type View = { phase: number; waypoint: number; progress: number; ground: Ground; altitude: number; complete: boolean };
type Footprint = { center: Ground; halfX: number; halfZ: number; rotation: number };

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const distance = (a: Ground, b: Ground) => Math.hypot(a.x - b.x, a.z - b.z);
const point = (x: number, z: number): Ground => ({ x, z });

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Build a stair-step route on the street grid. Holding x+z inside this strip
// keeps the entire route inside one horizontal band in the isometric view.
function connect(from: Ground, to: Ground, random: () => number): Route {
  const route = [from];
  let { x, z } = from;
  while (x !== to.x || z !== to.z) {
    const dx = Math.sign(to.x - x);
    const dz = Math.sign(to.z - z);
    const canX = dx !== 0 && Math.abs(x + dx + z - DIAGONAL) <= 1;
    const canZ = dz !== 0 && Math.abs(x + z + dz - DIAGONAL) <= 1;
    if (canX && (!canZ || random() < 0.5)) x += dx;
    else if (canZ) z += dz;
    else throw new Error("Mapping route left the street corridor");
    route.push(point(x, z));
  }
  return route;
}

function along(route: Route, progress: number) {
  if (route.length < 2) return route[0];
  const index = clamp(progress) * (route.length - 1);
  const a = Math.min(route.length - 2, Math.floor(index));
  const t = index - a;
  return point(
    route[a].x + (route[a + 1].x - route[a].x) * t,
    route[a].z + (route[a + 1].z - route[a].z) * t,
  );
}

function carPosition(car: Car, time: number) {
  const cycle = (car.offset + time * car.pace) % (car.route.length - 1);
  const side = Math.floor(cycle);
  const location = along(car.route, cycle / (car.route.length - 1));
  const next = car.route[side + 1];
  const current = car.route[side];
  return { ...location, across: next.x !== current.x };
}

// A camera looking straight down has an axis-aligned footprint, except
// during PERCEIVE when it spins a full turn to survey the area.
function inFootprint(target: Ground, center: Ground, halfX: number, halfZ: number, rotation = 0) {
  const dx = target.x - center.x;
  const dz = target.z - center.z;
  if (rotation === 0) return Math.abs(dx) <= halfX && Math.abs(dz) <= halfZ;
  const cos = Math.cos(-rotation);
  const sin = Math.sin(-rotation);
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;
  return Math.abs(localX) <= halfX && Math.abs(localZ) <= halfZ;
}

function generate(seed: number, buildingCount: number) {
  const random = randomFrom(seed);
  const pad = point(2, DIAGONAL - 2);
  // Keep the whole survey corridor centered cross-axis so it never drifts
  // under the hero's side text or headshot columns.
  const stops = [3, 4, 5, 6].map((x) => point(x, DIAGONAL - x));
  const launch = connect(pad, stops[0], random);
  const legs = stops.map((stop, i) => connect(stop, stops[i + 1] ?? pad, random));

  const parcels: { x: number; z: number; priority: number }[] = [];
  for (let z = 0; z < GRID; z++) {
    for (let x = 0; x < GRID; x++) {
      const depth = x + z + 1;
      if (depth <= 12) parcels.push({ x, z, priority: random() + Math.max(0, depth - 10) * 0.38 });
    }
  }
  // Narrower lots than the grid cell leave wide, clear streets between buildings.
  const buildings = parcels.sort((a, b) => a.priority - b.priority).slice(0, buildingCount).map(({ x, z }): Building => {
    const w = 0.32 + random() * 0.24;
    const d = 0.30 + random() * 0.26;
    const h = 0.19 + Math.pow(random(), 1.7) * (x + z < 8 ? 1.65 : 0.88);
    const dots = Array.from({ length: 14 }, (_, i) => {
      if (i < 6) return [random() * w, h, random() * d];
      if (i < 10) return [w, random() * h, random() * d];
      return [random() * w, random() * h, d];
    });
    return { x: x + (1 - w) / 2, z: z + (1 - d) / 2, w, d, h, dots, mappedAt: Infinity };
  }).sort((a, b) => a.x + a.z - b.x - b.z);

  for (const [i, stop] of stops.entries()) {
    const mapAt = DURATION.launch + i * STOP + DURATION.perceive;
    const actAt = mapAt + DURATION.map + DURATION.plan;
    const samples = Array.from({ length: 37 }, (_, step) => along(legs[i], smooth(step / 36)));
    for (const building of buildings) {
      const center = point(building.x + building.w / 2, building.z + building.d / 2);
      if (inFootprint(center, stop, FOOT.x, FOOT.z)) {
        const edge = Math.max(Math.abs(center.x - stop.x) / FOOT.x, Math.abs(center.z - stop.z) / FOOT.z);
        building.mappedAt = Math.min(building.mappedAt, mapAt + edge * DURATION.map * 0.78);
      }
      const firstSample = samples.findIndex((sample) => inFootprint(center, sample, FOOT_MOVING.x, FOOT_MOVING.z));
      if (firstSample >= 0) building.mappedAt = Math.min(building.mappedAt, actAt + firstSample / 36 * DURATION.act);
    }
  }

  const cars = Array.from({ length: 7 }, (_, i): Car => {
    // Each car drives a closed rectangle on streets. Scatter the circuits
    // along the survey strip so the sweep sees traffic across the city.
    const x = 1 + i;
    const z = DIAGONAL - x;
    const start = point(x, z);
    const end = point(Math.min(GRID, x + 1 + Math.floor(random() * 2)), Math.min(GRID, z + 1));
    const route = [start];
    for (let cx = x + 1; cx <= end.x; cx++) route.push(point(cx, z));
    for (let cz = z + 1; cz <= end.z; cz++) route.push(point(end.x, cz));
    for (let cx = end.x - 1; cx >= x; cx--) route.push(point(cx, end.z));
    for (let cz = end.z - 1; cz >= z; cz--) route.push(point(x, cz));
    return { route, offset: random() * (route.length - 1), pace: 0.46 + random() * 0.42, label: `car ${(0.9 + random() * 0.08).toFixed(2)} · ID ${String(i + 1).padStart(2, "0")}` };
  });

  return { pad, stops, launch, legs, buildings, cars };
}

function stateAt(time: number, city: ReturnType<typeof generate>): View {
  if (time < DURATION.launch) {
    const p = smooth(time / DURATION.launch);
    return { phase: 3, waypoint: 0, progress: p, ground: along(city.launch, p), altitude: FLIGHT_HEIGHT * p, complete: false };
  }
  if (time >= LAND_AT) {
    const p = clamp((time - LAND_AT) / DURATION.land);
    return { phase: 3, waypoint: 3, progress: p, ground: city.pad, altitude: FLIGHT_HEIGHT * (1 - smooth(p)), complete: time >= COMPLETE_AT };
  }
  const waypoint = Math.min(POINTS - 1, Math.floor((time - DURATION.launch) / STOP));
  const offset = time - DURATION.launch - waypoint * STOP;
  const ground = city.stops[waypoint];
  if (offset < DURATION.perceive) return { phase: 0, waypoint, progress: offset / DURATION.perceive, ground, altitude: FLIGHT_HEIGHT, complete: false };
  if (offset < DURATION.perceive + DURATION.map) return { phase: 1, waypoint, progress: (offset - DURATION.perceive) / DURATION.map, ground, altitude: FLIGHT_HEIGHT, complete: false };
  const planTime = offset - DURATION.perceive - DURATION.map;
  if (planTime < DURATION.plan) return { phase: 2, waypoint, progress: planTime / DURATION.plan, ground, altitude: FLIGHT_HEIGHT, complete: false };
  const progress = clamp((planTime - DURATION.plan) / DURATION.act);

  return { phase: 3, waypoint, progress, ground: along(city.legs[waypoint], smooth(progress)), altitude: FLIGHT_HEIGHT, complete: false };
}

// The caption's step: launch and the final return-to-pad leg are both
// phase 3 (ACT) but read very differently from a normal inter-stop flight.
function stepFor(view: View, time: number, cars: number, mapped: number): Step {
  if (view.complete) return { kind: "reset" };
  if (view.phase === 3) {
    if (view.waypoint === POINTS - 1) return { kind: "return" };
    const destination = time < DURATION.launch ? 1 : view.waypoint + 2;
    return { kind: "act", destination };
  }
  if (view.phase === 0) return { kind: "perceive", cars };
  if (view.phase === 1) return { kind: "map", mapped };
  return { kind: "plan", destination: view.waypoint === POINTS - 1 ? null : view.waypoint + 2 };
}

function footprintAt(view: View): Footprint {
  const rotation = view.phase === 0 ? view.progress * TAU : 0;
  const half = view.phase === 3 ? FOOT_MOVING : FOOT;
  return { center: view.ground, halfX: half.x, halfZ: half.z, rotation };
}

// Project the server's Three.js orthographic camera on Canvas 2D: a fixed
// matrix, fit to the hero so the city stays centered at any viewport size.
function worldBoundsScreen(m: readonly number[]) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const x of [0, GRID]) {
    for (const y of [0, WORLD_MAX_HEIGHT]) {
      for (const z of [0, GRID]) {
        const X = m[0] * x + m[4] * y + m[8] * z + m[12];
        const Y = m[1] * x + m[5] * y + m[9] * z + m[13];
        if (X < minX) minX = X;
        if (X > maxX) maxX = X;
        if (Y < minY) minY = Y;
        if (Y > maxY) maxY = Y;
      }
    }
  }
  return { minX, maxX, minY, maxY };
}

function projection(width: number, height: number, compact: boolean, m: readonly number[]) {
  const { minX, maxX, minY, maxY } = worldBoundsScreen(m);
  const widthFrac = compact ? 0.92 : 0.80;
  const heightFrac = compact ? 0.72 : 0.82;
  const scale = Math.min((width * widthFrac) / (maxX - minX), (height * heightFrac) / (maxY - minY));
  // Biased left of true center so the city and drone clear the headshot
  // column on the right without needing to shrink the scene.
  const centerXFrac = compact ? 0.5 : 0.44;
  const center = {
    x: width * centerXFrac - scale * (minX + maxX) / 2,
    y: height / 2 + scale * (minY + maxY) / 2,
  };
  return {
    scale,
    toScreen(x: number, y: number, z: number): Screen {
      return { x: center.x + scale * (m[0] * x + m[4] * y + m[8] * z + m[12]), y: center.y - scale * (m[1] * x + m[5] * y + m[9] * z + m[13]) };
    },
  };
}

function line(path: Path2D | CanvasRenderingContext2D, a: Screen, b: Screen) {
  path.moveTo(a.x, a.y);
  path.lineTo(b.x, b.y);
}

function wireBox(project: ReturnType<typeof projection>["toScreen"], b: Ground, w: number, h: number, d: number) {
  const corners = [[b.x, b.z], [b.x + w, b.z], [b.x + w, b.z + d], [b.x, b.z + d]];
  const bottom = corners.map(([x, z]) => project(x, 0, z));
  const top = corners.map(([x, z]) => project(x, h, z));
  const path = new Path2D();
  for (let i = 0; i < 4; i++) {
    line(path, bottom[i], bottom[(i + 1) % 4]);
    line(path, top[i], top[(i + 1) % 4]);
    line(path, bottom[i], top[i]);
  }
  return { path, top };
}

function drawTrack(ctx: CanvasRenderingContext2D, top: Screen[], label: string, opacity: number, width: number, exclude: Rect[], drone: Screen, droneGround: Screen) {
  const left = Math.min(...top.map((p) => p.x)) - 7;
  const right = Math.max(...top.map((p) => p.x)) + 7;
  const y = Math.min(...top.map((p) => p.y)) - 7;
  const bottom = Math.max(...top.map((p) => p.y)) + 7;
  if (left < 8 || right > width - 8) return false;
  for (const zone of exclude) {
    if (left < zone.right && right > zone.left && y < zone.bottom && bottom > zone.top) return false;
  }
  const size = 6;
  const centerX = (left + right) / 2;
  const centerY = (y + bottom) / 2;
  if (opacity > 0.08) {
    ctx.globalAlpha = opacity * 0.22;
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    line(ctx, { x: centerX, y: centerY }, droneGround);
    ctx.stroke();
  }
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (const [x, dx] of [[left, 1], [right, -1]]) {
    for (const [cy, dy] of [[y, 1], [bottom, -1]]) {
      ctx.moveTo(x + size * dx, cy);
      ctx.lineTo(x, cy);
      ctx.lineTo(x, cy + size * dy);
    }
  }
  ctx.stroke();
  const textWidth = ctx.measureText(label).width;
  const textX = Math.max(8, Math.min(width - textWidth - 7, left));
  const nearDrone = drone.x > textX - 20 && drone.x < textX + textWidth + 20 && Math.abs(y - 16 - drone.y) < 22;
  const baseline = nearDrone ? bottom + 17 : y - 7;
  ctx.fillStyle = BG;
  ctx.fillRect(textX - 3, baseline - 13, textWidth + 6, 17);
  ctx.fillStyle = INK;
  ctx.fillText(label, textX, baseline);
  ctx.globalAlpha = 1;
  return true;
}

function inSweep(car: Ground, stop: Ground, progress: number) {
  const angle = Math.atan2(car.z - stop.z, car.x - stop.x) - progress * TAU;
  return distance(car, stop) <= SWEEP_REACH && Math.cos(angle) > SWEEP_COS;
}

// A car gets a box the instant it's inside the live footprint. If it just
// left, fade the box out with a LOST label instead of snapping it away.
function trackAt(car: Car, time: number, view: View, city: ReturnType<typeof generate>) {
  const footprint = footprintAt(view);
  if (inFootprint(carPosition(car, time), footprint.center, footprint.halfX, footprint.halfZ, footprint.rotation)) return 1;
  if (view.phase === 0) {
    const start = DURATION.launch + view.waypoint * STOP;
    for (let age = 0.04; age <= 0.36; age += 0.04) {
      const t = time - age;
      const progress = (t - start) / DURATION.perceive;
      if (progress >= 0 && progress < 1 && inSweep(carPosition(car, t), city.stops[view.waypoint], progress)) return -Math.max(0, 1 - age / 0.37);
    }
    return 0;
  }
  for (let age = 0.05; age <= LOST_FADE; age += 0.05) {
    const t = time - age;
    if (t < 0) break;
    const pastView = stateAt(t, city);
    const pastFootprint = footprintAt(pastView);
    if (inFootprint(carPosition(car, t), pastFootprint.center, pastFootprint.halfX, pastFootprint.halfZ, pastFootprint.rotation)) {
      return -Math.max(0, 1 - age / LOST_FADE);
    }
  }
  return 0;
}

function carsInFootprint(city: ReturnType<typeof generate>, time: number, footprint: Footprint) {
  let count = 0;
  for (const car of city.cars) {
    if (inFootprint(carPosition(car, time), footprint.center, footprint.halfX, footprint.halfZ, footprint.rotation)) count++;
  }
  return count;
}

interface SceneSize { width: number; height: number; exclude?: Rect[]; compact?: boolean }

export function createMappingScene(canvas: HTMLCanvasElement, size: SceneSize, seed: number, cameraMatrix: readonly number[]) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ctx = context;
  const { width, height, exclude = [], compact = false } = size;
  const dpr = compact ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const city = generate(seed, compact ? 22 : 30);
  const { toScreen: project, scale } = projection(width, height, compact, cameraMatrix);
  const screen = (p: Ground, height = 0) => project(p.x, height, p.z);
  const buildingShapes = city.buildings.map((b) => ({
    ...b,
    outline: wireBox(project, b, b.w, b.h, b.d).path,
    center: point(b.x + b.w / 2, b.z + b.d / 2),
    points: b.dots.map(([x, y, z]) => project(b.x + x, y, b.z + z)),
  }));
  const grid = new Path2D();
  for (let i = -1; i <= GRID + 1; i += 0.5) {
    line(grid, project(-1, 0, i), project(GRID + 1, 0, i));
    line(grid, project(i, 0, -1), project(i, 0, GRID + 1));
  }

  function trace(route: Route, progress = 1) {
    const start = screen(route[0]);
    const max = progress * (route.length - 1);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i <= Math.floor(max); i++) {
      const vertex = screen(route[i]);
      ctx.lineTo(vertex.x, vertex.y);
    }
    const end = screen(along(route, progress));
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }

  function drawPad() {
    const center = screen(city.pad);
    const pad = new Path2D();
    const corners = [[-0.28, -0.28], [0.28, -0.28], [0.28, 0.28], [-0.28, 0.28]]
      .map(([x, z]) => project(city.pad.x + x, 0, city.pad.z + z));
    pad.moveTo(corners[0].x, corners[0].y);
    corners.slice(1).forEach((p) => pad.lineTo(p.x, p.y));
    pad.closePath();
    ctx.strokeStyle = BLUE;
    ctx.globalAlpha = 0.68;
    ctx.stroke(pad);
    ctx.fillStyle = BLUE;
    ctx.fillText("PAD", center.x - 9, center.y + Math.max(17, scale * 0.38));
  }

  function drawDrone(view: View, time: number) {
    const center = screen(view.ground, view.altitude);
    const rotor = Math.max(4, scale * 0.17);
    const arm = 0.32;
    const hover = view.altitude > 0.09 ? Math.sin(time * 2) * 0.8 : 0;
    const endpoints = [[-arm, -arm], [-arm, arm], [arm, -arm], [arm, arm]]
      .map(([x, z]) => project(view.ground.x + x, view.altitude, view.ground.z + z));
    ctx.save();
    ctx.translate(0, hover);

    const glow = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, rotor * 3.4);
    glow.addColorStop(0, "rgba(61,139,255,0.30)");
    glow.addColorStop(1, "rgba(61,139,255,0)");
    ctx.globalAlpha = view.altitude > 0.02 ? 1 : 0;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(center.x, center.y, rotor * 3.4, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const p of endpoints) {
      line(ctx, center, p);
      ctx.moveTo(p.x + rotor, p.y);
      ctx.ellipse(p.x, p.y, rotor, rotor * 0.51, 0, 0, TAU);
    }
    ctx.stroke();

    // A spinning blade line through each rotor sells the hover.
    const spin = time * 11;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const p of endpoints) {
      const bx = Math.cos(spin) * rotor;
      const by = Math.sin(spin) * rotor * 0.51;
      line(ctx, { x: p.x - bx, y: p.y - by }, { x: p.x + bx, y: p.y + by });
    }
    ctx.stroke();

    ctx.fillStyle = BLUE;
    ctx.fillRect(center.x - 3.4, center.y - 3.4, 6.8, 6.8);
    ctx.restore();
  }

  // Four thin lines from the drone to its footprint, the footprint itself
  // (a filled rectangle with a scan line), and a tiny CAM/FOV label.
  function drawVision(view: View, time: number, reset: number) {
    const footprint = footprintAt(view);
    const drone = screen(view.ground, view.altitude);
    const local = [[-footprint.halfX, -footprint.halfZ], [footprint.halfX, -footprint.halfZ], [footprint.halfX, footprint.halfZ], [-footprint.halfX, footprint.halfZ]];
    const cos = Math.cos(footprint.rotation);
    const sin = Math.sin(footprint.rotation);
    const corners = local.map(([lx, lz]) => {
      const x = footprint.center.x + lx * cos - lz * sin;
      const z = footprint.center.z + lx * sin + lz * cos;
      return screen(point(x, z));
    });

    ctx.globalAlpha = (view.altitude / FLIGHT_HEIGHT) * reset;
    const fill = new Path2D();
    fill.moveTo(corners[0].x, corners[0].y);
    corners.slice(1).forEach((p) => fill.lineTo(p.x, p.y));
    fill.closePath();
    ctx.fillStyle = "rgba(61,139,255,0.12)";
    ctx.fill(fill);
    ctx.strokeStyle = "rgba(61,139,255,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke(fill);

    ctx.strokeStyle = "rgba(61,139,255,0.5)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (const p of corners) line(ctx, drone, p);
    ctx.stroke();

    // Scan line: a steady back-and-forth sweep once the camera settles,
    // skipped mid-rotation during PERCEIVE to keep that cue uncluttered.
    if (view.phase !== 0) {
      const phase = time % 1;
      const u = (phase < 0.5 ? phase : 1 - phase) * 2;
      const lx = -footprint.halfX + u * footprint.halfX * 2;
      const a = point(footprint.center.x + lx * cos - -footprint.halfZ * sin, footprint.center.z + lx * sin + -footprint.halfZ * cos);
      const b = point(footprint.center.x + lx * cos - footprint.halfZ * sin, footprint.center.z + lx * sin + footprint.halfZ * cos);
      ctx.strokeStyle = "rgba(141,186,255,0.85)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      line(ctx, screen(a), screen(b));
      ctx.stroke();
    }

    const labelAt = { x: (drone.x + corners[1].x) / 2, y: (drone.y + corners[1].y) / 2 };
    ctx.font = `${compact ? 8 : 9}px ui-monospace, monospace`;
    ctx.fillStyle = "rgba(141,186,255,0.8)";
    ctx.fillText("CAM 01 · FOV 90°", labelAt.x + 6, labelAt.y - 4);
  }

  function render(time: number, poster = false): Status {
    const view = stateAt(time, city);
    const reset = 1 - smooth(clamp((time - COMPLETE_AT - 0.2) / (DURATION.reset - 0.2)));
    const drift = compact || poster ? 0 : Math.min(3.3, scale * 0.04);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(drift * Math.sin(time / LOOP * TAU), drift * Math.sin(time / LOOP * TAU * 2) * 0.55);
    ctx.font = `${compact ? 9 : 10}px ui-monospace, monospace`;
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = GRID_COLOR;
    ctx.globalAlpha = 0.72;
    ctx.stroke(grid);
    ctx.globalAlpha = 1;

    drawVision(view, time, reset);
    const footprint = footprintAt(view);

    let mapped = 0;
    for (const building of buildingShapes) {
      const revealed = smooth(clamp((time - building.mappedAt) / 0.5)) * reset;
      const everMapped = revealed > 0.04;
      if (revealed > 0.45) mapped++;
      const insideNow = inFootprint(building.center, footprint.center, footprint.halfX, footprint.halfZ, footprint.rotation);
      ctx.strokeStyle = insideNow ? BLUE : INK;
      ctx.globalAlpha = insideNow ? 0.92 * reset : everMapped ? 0.35 * reset : 0.06 * reset;
      ctx.stroke(building.outline);
      if (everMapped) {
        ctx.fillStyle = insideNow ? BLUE : INK;
        ctx.globalAlpha = (insideNow ? 0.55 : 0.4) * reset;
        const shown = Math.ceil(building.points.length * clamp(revealed * 1.3));
        for (const p of building.points.slice(0, shown)) ctx.fillRect(p.x, p.y, compact ? 0.85 : 1.2, compact ? 0.85 : 1.2);
      }
    }

    const vehicles = city.cars.map((car) => {
      const place = carPosition(car, time);
      const w = place.across ? 0.19 : 0.1;
      const d = place.across ? 0.1 : 0.19;
      const box = wireBox(project, point(place.x - w / 2, place.z - d / 2), w, 0.07, d);
      ctx.strokeStyle = MUTED;
      ctx.globalAlpha = 0.5;
      ctx.stroke(box.path);
      return { car, place, box };
    });

    ctx.lineWidth = 1.05;
    ctx.strokeStyle = BLUE;
    ctx.globalAlpha = 0.19 * reset;
    trace(city.launch, time < DURATION.launch ? view.progress : 1);
    for (let i = 0; i < view.waypoint; i++) trace(city.legs[i]);
    if (time >= LAND_AT) trace(city.legs[POINTS - 1]);

    const planning = view.phase === 2;
    const flying = view.phase === 3 && time >= DURATION.launch && time < LAND_AT;
    if (planning || flying) {
      ctx.setLineDash([5, 5]);
      ctx.globalAlpha = 0.83;
      trace(city.legs[view.waypoint], planning ? smooth(view.progress) : 1);
      ctx.setLineDash([]);
    }

    const marker = compact ? 3 : 4;
    const close = scale < 36;
    for (const [i, stop] of city.stops.entries()) {
      const p = screen(stop);
      const active = i === view.waypoint;
      ctx.strokeStyle = BLUE;
      ctx.globalAlpha = (active ? 0.9 : i < view.waypoint ? 0.45 : 0.55) * (0.40 + 0.60 * reset);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - marker);
      ctx.lineTo(p.x + marker, p.y);
      ctx.lineTo(p.x, p.y + marker);
      ctx.lineTo(p.x - marker, p.y);
      ctx.closePath();
      ctx.stroke();
      if (!close || compact) {
        ctx.fillStyle = BLUE;
        ctx.fillText(`0${i + 1}`, p.x + 6, p.y + 12);
      }
    }

    drawPad();
    drawDrone(view, time);

    let tracks = 0;
    let lastLabelX = -Infinity;
    const drone = screen(view.ground, view.altitude);
    const droneGround = screen(view.ground);
    ctx.font = `${compact ? 11 : 13}px ui-monospace, monospace`;
    const posterCars = poster ? vehicles.slice().sort((a, b) => distance(a.place, view.ground) - distance(b.place, view.ground)) : vehicles;
    for (const { car, box } of posterCars) {
      const strength = poster ? (tracks > 0 ? 0 : 1) : trackAt(car, time, view, city);
      if (!strength) continue;
      const x = box.top[0].x;
      if (Math.abs(x - lastLabelX) < (compact ? 90 : 130)) continue;
      const shown = drawTrack(ctx, box.top, strength < 0 ? `LOST · ${car.label.slice(-5)}` : car.label, Math.abs(strength) * 0.95, width, exclude, drone, droneGround);
      if (shown) {
        lastLabelX = x;
        if (strength > 0) tracks++;
      }
    }
    ctx.restore();
    const mappedPct = Math.round(100 * mapped / buildingShapes.length);
    const cars = carsInFootprint(city, time, footprint);
    return { phase: view.phase, step: stepFor(view, time, cars, mappedPct), drone };
  }

  return { render };
}

// Late in the fourth stop's plan, after most mapping has accumulated.
export const POSTER_TIME = DURATION.launch + (POINTS - 1) * STOP + DURATION.perceive + DURATION.map + DURATION.plan * 0.90;
