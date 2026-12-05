import { OrthographicCamera } from "three/src/cameras/OrthographicCamera.js";
import { Matrix4 } from "three/src/math/Matrix4.js";

const DURATION = { launch: 0.65, perceive: 1.5, map: 1.5, plan: 1, act: 2.35, land: 0.55, reset: 1.4 };
const STOP = DURATION.perceive + DURATION.map + DURATION.plan + DURATION.act;
const POINTS = 4;
const LAND_AT = DURATION.launch + STOP * POINTS;
const COMPLETE_AT = LAND_AT + DURATION.land;
export const LOOP = COMPLETE_AT + DURATION.reset;
export const POSTER_SEED = 724031;
const GRID = 9;
const DIAGONAL = 9;
const RANGE = 3.25;
const MOVING_RANGE = RANGE * 0.73;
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
type Status = { phase: number; waypoint: number; mapped: number; tracks: number; complete: boolean };
export type ClearBand = { top: number; bottom: number };
type View = { phase: number; waypoint: number; progress: number; ground: Ground; altitude: number; complete: boolean };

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

function generate(seed: number, buildingCount: number) {
  const random = randomFrom(seed);
  const pad = point(1, DIAGONAL - 1);
  const stops = [2, 3 + Math.floor(random() * 2), 5 + Math.floor(random() * 2), 7 + Math.floor(random() * 2)]
    .map((x) => point(x, DIAGONAL - x));
  const launch = connect(pad, stops[0], random);
  const legs = stops.map((stop, i) => connect(stop, stops[i + 1] ?? pad, random));

  const parcels: { x: number; z: number; priority: number }[] = [];
  for (let z = 0; z < GRID; z++) {
    for (let x = 0; x < GRID; x++) {
      const depth = x + z + 1;
      if (depth <= 12) parcels.push({ x, z, priority: random() + Math.max(0, depth - 10) * 0.38 });
    }
  }
  const buildings = parcels.sort((a, b) => a.priority - b.priority).slice(0, buildingCount).map(({ x, z }): Building => {
    const w = 0.45 + random() * 0.25;
    const d = 0.43 + random() * 0.28;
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
      const range = distance(center, stop);
      if (range <= RANGE) building.mappedAt = Math.min(building.mappedAt, mapAt + range / RANGE * DURATION.map * 0.78);
      const firstSample = samples.findIndex((sample) => distance(center, sample) <= MOVING_RANGE);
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

// Three provides the orthographic camera. Draw its projected wire geometry on
// Canvas 2D so the island doesn't ship or initialize Three's WebGL renderer.
function projection(width: number, band: ClearBand, compact: boolean) {
  const room = band.bottom - band.top;
  const center = { x: width * (compact ? 0.50 : 0.68), y: band.top + room * 0.53 };
  const margin = compact ? 27 : 62;
  const scale = Math.max(6, Math.min(width * (compact ? 0.085 : 0.062), (width - center.x - margin) / 4.95, room / 1.47, 106));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(14.5, 10, 14.5);
  camera.lookAt(4.5, 0, 4.5);
  camera.updateMatrixWorld();
  const m = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;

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

function drawTrack(ctx: CanvasRenderingContext2D, top: Screen[], label: string, opacity: number, width: number, band: ClearBand, drone: Screen) {
  const left = Math.min(...top.map((p) => p.x)) - 5;
  const right = Math.max(...top.map((p) => p.x)) + 5;
  const y = Math.min(...top.map((p) => p.y)) - 5;
  const bottom = Math.max(...top.map((p) => p.y)) + 5;
  if (y < band.top || bottom > band.bottom + 8 || left < 8 || right > width - 8) return false;
  const size = 4;
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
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
  const nearDrone = drone.x > textX - 20 && drone.x < textX + textWidth + 20 && Math.abs(y - 10 - drone.y) < 19;
  const baseline = nearDrone || y - 16 < band.top ? bottom + 12 : y - 5;
  ctx.fillStyle = BG;
  ctx.fillRect(textX - 3, baseline - 10, textWidth + 6, 13);
  ctx.fillStyle = INK;
  ctx.fillText(label, textX, baseline);
  ctx.globalAlpha = 1;
  return true;
}

function inSweep(car: Ground, stop: Ground, progress: number) {
  const angle = Math.atan2(car.z - stop.z, car.x - stop.x) - progress * TAU;
  return distance(car, stop) <= RANGE && Math.cos(angle) > 0.72;
}

function trackAt(car: Car, time: number, view: View, city: ReturnType<typeof generate>) {
  if (view.phase !== 0 && view.phase !== 1) return 0;
  const start = DURATION.launch + view.waypoint * STOP;
  const stop = city.stops[view.waypoint];
  for (let age = 0; age <= 0.36; age += 0.04) {
    const t = time - age;
    const progress = (t - start) / DURATION.perceive;
    if (progress >= 0 && progress < 1 && inSweep(carPosition(car, t), stop, progress)) return age === 0 ? 1 : -Math.max(0, 1 - age / 0.37);
  }
  return 0;
}

interface SceneSize { width: number; height: number; band: ClearBand; compact?: boolean }

export function createMappingScene(canvas: HTMLCanvasElement, size: SceneSize, seed: number) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ctx = context;
  const { width, height, band, compact = false } = size;
  const dpr = compact ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const city = generate(seed, compact ? 26 : 52);
  const { toScreen: project, scale } = projection(width, band, compact);
  const screen = (p: Ground, height = 0) => project(p.x, height, p.z);
  const buildingShapes = city.buildings.map((b) => ({
    ...b,
    outline: wireBox(project, b, b.w, b.h, b.d).path,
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
    const rotor = Math.max(2, scale * 0.085);
    const arm = 0.18;
    const hover = view.altitude > 0.09 ? Math.sin(time * 2) * 0.8 : 0;
    const endpoints = [[-arm, -arm], [-arm, arm], [arm, -arm], [arm, arm]]
      .map(([x, z]) => project(view.ground.x + x, view.altitude, view.ground.z + z));
    ctx.save();
    ctx.translate(0, hover);
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const p of endpoints) {
      line(ctx, center, p);
      ctx.moveTo(p.x + rotor, p.y);
      ctx.ellipse(p.x, p.y, rotor, rotor * 0.51, 0, 0, TAU);
    }
    ctx.stroke();
    ctx.fillStyle = BLUE;
    ctx.fillRect(center.x - 1.7, center.y - 1.7, 3.4, 3.4);
    ctx.restore();
  }

  function coverage(view: View, reset: number) {
    const ground = screen(view.ground);
    const radius = scale * (view.phase === 3 ? MOVING_RANGE : RANGE);
    ctx.save();
    ctx.translate(ground.x, ground.y);
    ctx.scale(1, 1 / Math.sqrt(3));
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    glow.addColorStop(0, "rgba(0,110,254,0.11)");
    glow.addColorStop(0.78, "rgba(0,110,254,0.045)");
    glow.addColorStop(1, "rgba(0,110,254,0)");
    ctx.globalAlpha = (view.altitude / FLIGHT_HEIGHT) * reset;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();

    if (view.phase === 0) {
      const angle = TAU * view.progress;
      // Project the world-angle beam so it's aligned with vehicle acquisition.
      const tip = screen(point(view.ground.x + Math.cos(angle) * RANGE, view.ground.z + Math.sin(angle) * RANGE));
      const theta = Math.atan2((tip.y - ground.y) * Math.sqrt(3), tip.x - ground.x);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, theta - 0.49, theta + 0.49);
      ctx.closePath();
      ctx.fillStyle = "rgba(0,110,254,0.12)";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(theta) * radius, Math.sin(theta) * radius);
      ctx.strokeStyle = "rgba(61,139,255,0.42)";
      ctx.stroke();
    } else if (view.phase === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * Math.max(0.05, smooth(view.progress)), 0, TAU);
      ctx.strokeStyle = "rgba(61,139,255,0.23)";
      ctx.stroke();
    }
    ctx.restore();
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

    coverage(view, reset);
    let mapped = 0;
    for (const building of buildingShapes) {
      const discovered = smooth(clamp((time - building.mappedAt) / 0.65)) * reset;
      if (discovered > 0.45) mapped++;
      ctx.strokeStyle = INK;
      ctx.globalAlpha = 0.05 + 0.35 * discovered;
      ctx.stroke(building.outline);
      if (discovered > 0.07) {
        ctx.fillStyle = INK;
        ctx.globalAlpha = 0.38 * discovered;
        for (const p of building.points) ctx.fillRect(p.x, p.y, compact ? 0.85 : 1.2, compact ? 0.85 : 1.2);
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
    const posterCars = poster ? vehicles.slice().sort((a, b) => distance(a.place, view.ground) - distance(b.place, view.ground)) : vehicles;
    for (const { car, box } of posterCars) {
      const strength = poster ? (tracks > 0 ? 0 : 1) : trackAt(car, time, view, city);
      if (!strength) continue;
      const x = box.top[0].x;
      if (Math.abs(x - lastLabelX) < (compact ? 78 : 113)) continue;
      const shown = drawTrack(ctx, box.top, strength < 0 ? `LOST · ${car.label.slice(-5)}` : car.label, Math.abs(strength) * 0.95, width, band, drone);
      if (shown) {
        lastLabelX = x;
        if (strength > 0) tracks++;
      }
    }
    ctx.restore();
    return { phase: view.phase, waypoint: view.waypoint + 1, mapped: Math.round(100 * mapped / buildingShapes.length), tracks, complete: view.complete };
  }

  return { render };
}

// Late in the fourth stop's plan, after most mapping has accumulated.
export const POSTER_TIME = DURATION.launch + (POINTS - 1) * STOP + DURATION.perceive + DURATION.map + DURATION.plan * 0.90;
