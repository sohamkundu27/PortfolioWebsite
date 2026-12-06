// A single continuous, seamlessly-looping isometric scene: a drone cruises a
// closed circuit over a small city whose buildings are formed from small
// particles that assemble once (precomputed scatter -> final trajectories),
// then stay static for the rest of the session. No per-frame physics, no
// pathfinding -- every trajectory is computed up front at generation time.

const GRID = 9;
const DIAGONAL = 9;
const WORLD_MAX_HEIGHT = 1.95;
const FLIGHT_HEIGHT = 0.37;
const TAU = 2 * Math.PI;
const BASE_BLUE = "#3a6ea5";
const BLUE = "#3d8bff";
const GLOW = "#7fc3ff";
const MUTED = "#8b9096";
const GRID_COLOR = "#1f2327";

const LOOP_SECONDS = 22;
const DRONE_ASSEMBLE = 1.1;
const PARTICLE_DURATION = 0.55;
const ASSEMBLE_STAGGER = 0.65;
const ASSEMBLE_WINDOW = ASSEMBLE_STAGGER + PARTICLE_DURATION;
// How far ahead of the physical reveal point buildings start assembling, so
// the effect reads as "forming" rather than "popping" right under the drone.
const REVEAL_LEAD = 0.9;

// The drone's ground-projected field of view -- half-extents in world units.
const FOOT = { x: 1.4, z: 1.05 };
const ILLUM_RAMP_IN = 0.3;
const ILLUM_RAMP_OUT = 1.1;
const SCAN_PERIOD = 2.2;

type Ground = { x: number; z: number };
type Screen = { x: number; y: number };
type Route = Ground[];

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const point = (x: number, z: number): Ground => ({ x, z });

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Build a stair-step route on the street grid. Holding x+z inside this strip
// keeps the entire loop inside one horizontal band in the isometric view.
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
    else throw new Error("Route left the street corridor");
    route.push(point(x, z));
  }
  return route;
}

function along(route: Route, progress: number) {
  const index = clamp(progress) * (route.length - 1);
  const a = Math.min(route.length - 2, Math.floor(index));
  const t = index - a;
  return point(
    route[a].x + (route[a + 1].x - route[a].x) * t,
    route[a].z + (route[a + 1].z - route[a].z) * t,
  );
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
  const widthFrac = compact ? 0.94 : 0.80;
  const heightFrac = compact ? 0.86 : 0.82;
  const scale = Math.min((width * widthFrac) / (maxX - minX), (height * heightFrac) / (maxY - minY));
  const center = {
    x: width / 2 - scale * (minX + maxX) / 2,
    y: height / 2 + scale * (minY + maxY) / 2,
  };
  return {
    scale,
    toScreen(x: number, y: number, z: number): Screen {
      return { x: center.x + scale * (m[0] * x + m[4] * y + m[8] * z + m[12]), y: center.y - scale * (m[1] * x + m[5] * y + m[9] * z + m[13]) };
    },
  };
}

interface Particle {
  // Final, assembled screen position (and alpha) -- the resting state.
  fx: number; fy: number;
  // Scatter start screen position, before assembling in.
  sx: number; sy: number;
  delay: number;
  accent: boolean;
}

interface BuildingBlueprint {
  x: number; z: number; w: number; h: number; d: number;
  localParticles: {
    x: number; y: number; z: number;
    fallHeight: number; jitterX: number; jitterZ: number;
    delay: number; accent: boolean;
  }[];
  assembleAt: number;
}

// For every building, the time windows (within one loop) during which the
// drone's field of view overlaps its center -- found once here by sampling
// the route at fixed resolution, not per-frame. At render time this is a
// flat lookup against the current loop-relative time, no geometry at all.
function footprintWindows(route: Route, centers: Ground[], loopSeconds: number) {
  const SAMPLES = 240;
  const inside = centers.map(() => new Array<boolean>(SAMPLES));
  for (let s = 0; s < SAMPLES; s++) {
    const pos = along(route, s / SAMPLES);
    centers.forEach((c, i) => {
      inside[i][s] = Math.abs(c.x - pos.x) <= FOOT.x && Math.abs(c.z - pos.z) <= FOOT.z;
    });
  }
  return inside.map((arr) => {
    const intervals: { enter: number; exit: number }[] = [];
    let start = -1;
    for (let s = 0; s < SAMPLES; s++) {
      if (arr[s] && start < 0) start = s;
      if (!arr[s] && start >= 0) { intervals.push({ enter: (start / SAMPLES) * loopSeconds, exit: (s / SAMPLES) * loopSeconds }); start = -1; }
    }
    if (start >= 0) intervals.push({ enter: (start / SAMPLES) * loopSeconds, exit: loopSeconds });
    return intervals;
  });
}

// A flat lookup, not a simulation: how illuminated a building is right now,
// given its precomputed field-of-view windows and the current loop time.
function illumAt(intervals: { enter: number; exit: number }[], t: number) {
  let level = 0;
  for (const { enter, exit } of intervals) {
    if (t < enter - ILLUM_RAMP_IN || t > exit + ILLUM_RAMP_OUT) continue;
    if (t < enter) level = Math.max(level, (t - (enter - ILLUM_RAMP_IN)) / ILLUM_RAMP_IN);
    else if (t <= exit) level = 1;
    else level = Math.max(level, 1 - (t - exit) / ILLUM_RAMP_OUT);
  }
  return level;
}

// A single faint stroke of the box's 12 edges -- virtually free regardless
// of particle budget -- that guarantees the shape reads as "a building" even
// where the particle scatter alone would be too sparse to look continuous.
function boxOutline(project: ReturnType<typeof projection>["toScreen"], bx: number, bz: number, w: number, h: number, d: number) {
  const { bottom, top, verticals } = boxEdges(w, h, d);
  const path = new Path2D();
  for (const [ax, ay, az, bx2, by, bz2] of [...bottom, ...top, ...verticals]) {
    const a = project(bx + ax, ay, bz + az);
    const b = project(bx + bx2, by, bz + bz2);
    path.moveTo(a.x, a.y);
    path.lineTo(b.x, b.y);
  }
  return path;
}

// The 12 edges of a w x h x d box, grouped so the top perimeter and the
// vertical corners -- the edges that most strongly read as "a 3D box" in an
// isometric view -- can be weighted more heavily than the bottom perimeter,
// which sits near the grid and contributes little to recognizability.
function boxEdges(w: number, h: number, d: number) {
  const bottom: [number, number, number, number, number, number][] = [
    [0, 0, 0, w, 0, 0], [w, 0, 0, w, 0, d], [w, 0, d, 0, 0, d], [0, 0, d, 0, 0, 0],
  ];
  const top: [number, number, number, number, number, number][] = [
    [0, h, 0, w, h, 0], [w, h, 0, w, h, d], [w, h, d, 0, h, d], [0, h, d, 0, h, 0],
  ];
  const verticals: [number, number, number, number, number, number][] = [
    [0, 0, 0, 0, h, 0], [w, 0, 0, w, h, 0], [w, 0, d, w, h, d], [0, 0, d, 0, h, d],
  ];
  return { bottom, top, verticals };
}

// Particles distributed along a box's edges (for a crisp, recognizable
// silhouette, biased toward the top perimeter and corners) plus a light
// interior scatter for a touch of volume.
function boxParticles(w: number, h: number, d: number, count: number, random: () => number) {
  const { bottom, top, verticals } = boxEdges(w, h, d);
  const weighted: { edge: [number, number, number, number, number, number]; weight: number }[] = [];
  for (const e of top) weighted.push({ edge: e, weight: Math.hypot(e[3] - e[0], e[4] - e[1], e[5] - e[2]) * 1.6 });
  for (const e of verticals) weighted.push({ edge: e, weight: Math.hypot(e[3] - e[0], e[4] - e[1], e[5] - e[2]) * 1.3 });
  for (const e of bottom) weighted.push({ edge: e, weight: Math.hypot(e[3] - e[0], e[4] - e[1], e[5] - e[2]) * 0.5 });
  const total = weighted.reduce((s, e) => s + e.weight, 0);

  const points: { x: number; y: number; z: number }[] = [];
  const edgeCount = Math.round(count * 0.85);
  for (let i = 0; i < edgeCount; i++) {
    const r = random() * total;
    let acc = 0, chosen = weighted[weighted.length - 1].edge;
    for (const w2 of weighted) { acc += w2.weight; if (r <= acc) { chosen = w2.edge; break; } }
    const [ax, ay, az, bx, by, bz] = chosen;
    const t = random();
    points.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: az + (bz - az) * t });
  }
  // A light interior scatter (roof + walls) for a touch of volume.
  for (let i = edgeCount; i < count; i++) {
    const face = Math.floor(random() * 3);
    if (face === 0) points.push({ x: random() * w, y: h, z: random() * d });
    else if (face === 1) points.push({ x: random() < 0.5 ? 0 : w, y: random() * h, z: random() * d });
    else points.push({ x: random() * w, y: random() * h, z: random() < 0.5 ? 0 : d });
  }
  return points;
}

function generate(seed: number, buildingCount: number) {
  const random = randomFrom(seed);
  const stops = [3, 4, 5, 6].map((x) => point(x, DIAGONAL - x));
  // A closed quadrilateral circuit -- the drone never has to land or jump.
  const legs = stops.map((stop, i) => connect(stop, stops[(i + 1) % stops.length], random));
  const route: Route = [];
  legs.forEach((leg, i) => route.push(...(i === 0 ? leg : leg.slice(1))));

  const parcels: { x: number; z: number; priority: number }[] = [];
  for (let z = 0; z < GRID; z++) {
    for (let x = 0; x < GRID; x++) {
      const depth = x + z + 1;
      if (depth <= 12) parcels.push({ x, z, priority: random() + Math.max(0, depth - 10) * 0.38 });
    }
  }
  // Total particle budget split across buildings -- fewer, denser buildings
  // read far more clearly as "3D objects" than many sparse ones.
  const budget = buildingCount <= 10 ? 560 : 2700;
  const particlesPerBuilding = Math.max(24, Math.round(budget / buildingCount));
  const buildings: BuildingBlueprint[] = parcels
    .sort((a, b) => a.priority - b.priority)
    .slice(0, buildingCount)
    .map(({ x, z }) => {
      const w = 0.32 + random() * 0.24;
      const d = 0.30 + random() * 0.26;
      const h = 0.19 + Math.pow(random(), 1.7) * (x + z < 8 ? 1.65 : 0.88);
      const bx = x + (1 - w) / 2;
      const bz = z + (1 - d) / 2;
      const raw = boxParticles(w, h, d, particlesPerBuilding, random);
      const localParticles = raw.map((p) => ({
        ...p,
        fallHeight: 1.1 + random() * 1.7,
        jitterX: (random() - 0.5) * 0.5,
        jitterZ: (random() - 0.5) * 0.5,
        delay: random() * ASSEMBLE_STAGGER,
        accent: random() < 0.14,
      }));
      return { x: bx, z: bz, w, h, d, localParticles, assembleAt: 0 };
    })
    .sort((a, b) => a.x + a.z - b.x - b.z);

  // Each building "assembles" as the drone's route passes nearest to it --
  // found once here by scanning route vertices, not at render time.
  for (const b of buildings) {
    const center = point(b.x + b.w / 2, b.z + b.d / 2);
    let best = Infinity;
    let bestIndex = 0;
    route.forEach((v, i) => {
      const dist = Math.hypot(v.x - center.x, v.z - center.z);
      if (dist < best) { best = dist; bestIndex = i; }
    });
    const fraction = bestIndex / (route.length - 1);
    b.assembleAt = Math.max(0, fraction * LOOP_SECONDS - REVEAL_LEAD);
  }

  const cars = Array.from({ length: 4 }, (_, i) => {
    const x = 2 + i * 1.6;
    const z = DIAGONAL - x;
    const start = point(Math.round(x), Math.round(z));
    const end = point(Math.min(GRID, start.x + 2), Math.min(GRID, start.z + 1));
    const loop = [start];
    for (let cx = start.x + 1; cx <= end.x; cx++) loop.push(point(cx, start.z));
    for (let cz = start.z + 1; cz <= end.z; cz++) loop.push(point(end.x, cz));
    for (let cx = end.x - 1; cx >= start.x; cx--) loop.push(point(cx, end.z));
    for (let cz = end.z - 1; cz >= start.z; cz--) loop.push(point(start.x, cz));
    return { loop, offset: random() * (loop.length - 1), pace: 0.5 + random() * 0.3 };
  });

  return { route, buildings, cars };
}

interface SceneSize { width: number; height: number; compact?: boolean }

export type SceneQuality = "full" | "balanced" | "light";

const QUALITY = {
  full: { pixelRatio: 1.5, particleStep: 1 },
  balanced: { pixelRatio: 1, particleStep: 2 },
  light: { pixelRatio: 0.8, particleStep: 4 },
} as const;

function createAmbientField(width: number, height: number, count: number) {
  // A separate seed leaves the route and city layout untouched.
  const random = randomFrom(0x49a5e7);
  return [
    { opacity: 0.09, size: 0.9, travel: 0.65 },
    { opacity: 0.15, size: 1.15, travel: 0.85 },
    { opacity: 0.23, size: 1.35, travel: 1 },
  ].map((layer) => ({
    ...layer,
    particles: Array.from({ length: count }, (_, index) => {
      // Keep the upper corners and central content clear. Half of each
      // layer runs along the bottom, with the rest spaced along the sides.
      const bottom = index >= count / 2;
      const x = bottom ? lerp(0.06, 0.94, random()) : lerp(0.025, 0.19, random());
      const nx = !bottom && index >= count / 4 ? 1 - x : x;
      const ny = bottom ? lerp(0.72, 0.94, random()) : lerp(0.2, 0.84, random());
      return {
        x: nx * width,
        y: ny * height,
        // Neighboring dots share the wave, with a little phase variation
        // to keep the field from moving as a single rigid sheet.
        phase: nx * TAU * 2 + ny * Math.PI + random() * 0.75,
      };
    }),
  }));
}

export function createMappingScene(
  canvas: HTMLCanvasElement,
  size: SceneSize,
  seed: number,
  cameraMatrix: readonly number[],
  quality: SceneQuality = "full",
) {
  if (typeof Path2D !== "function") return null;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ctx = context;
  const { width, height, compact = false } = size;
  let dpr = 1;
  let particleStep = 1;
  function setQuality(level: SceneQuality) {
    const { pixelRatio, particleStep: step } = QUALITY[level];
    // Bound total backing-store pixels as well as each dimension. Large
    // high-DPI windows can otherwise exhaust the browser's canvas budget.
    dpr = Math.min(compact ? 1 : window.devicePixelRatio || 1, pixelRatio,
      Math.sqrt(4_000_000 / (width * height)), 4096 / Math.max(width, height));
    particleStep = step;
    const canvasWidth = Math.max(1, Math.floor(width * dpr));
    const canvasHeight = Math.max(1, Math.floor(height * dpr));
    if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
    if (canvas.height !== canvasHeight) canvas.height = canvasHeight;
  }
  setQuality(quality);
  const buildingCount = compact ? 9 : 22;
  const city = generate(seed, buildingCount);
  const { toScreen: project, scale } = projection(width, height, compact, cameraMatrix);
  const dotSize = compact ? 1.1 : 1.5;
  const ambientField = createAmbientField(width, height, compact ? 24 : 48);
  const ambientDrift = Math.min(10, width * 0.008);
  const ambientSwell = Math.min(7, height * 0.009);

  // For every building, the time windows (within one loop) during which the
  // drone's field of view passes over it -- found once by sampling the
  // route, not per-frame.
  const footprintIntervals = footprintWindows(
    city.route,
    city.buildings.map((b) => point(b.x + b.w / 2, b.z + b.d / 2)),
    LOOP_SECONDS,
  );

  // Pure screen-space precompute: the camera projection is affine, so
  // lerp(project(a), project(b), t) === project(lerp(a, b, t)) -- there is
  // no per-frame 3D math at all, just a 2D lerp between two cached points.
  const buildings = city.buildings.map((b, i) => {
    const particles: Particle[] = b.localParticles.map((p) => {
      const final = project(b.x + p.x, p.y, b.z + p.z);
      const scatter = project(b.x + p.x + p.jitterX, p.y + p.fallHeight, b.z + p.z + p.jitterZ);
      return { fx: final.x, fy: final.y, sx: scatter.x, sy: scatter.y, delay: p.delay, accent: p.accent };
    });
    const outline = boxOutline(project, b.x, b.z, b.w, b.h, b.d);
    return { assembleAt: b.assembleAt, particles, outline, footprint: footprintIntervals[i], illum: 0 };
  });

  const grid = new Path2D();
  for (let i = -1; i <= GRID + 1; i += 0.5) {
    grid.moveTo(project(-1, 0, i).x, project(-1, 0, i).y);
    grid.lineTo(project(GRID + 1, 0, i).x, project(GRID + 1, 0, i).y);
    grid.moveTo(project(i, 0, -1).x, project(i, 0, -1).y);
    grid.lineTo(project(i, 0, GRID + 1).x, project(i, 0, GRID + 1).y);
  }

  // A small, recognizable quadcopter silhouette made of particles: a body
  // cluster, four arms, four rotor rings. Fixed local template, re-projected
  // each frame at the drone's current world position (it never stops moving).
  const droneTemplate = (() => {
    const arm = 0.32;
    const pts: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < 6; i++) pts.push({ x: (i % 3 - 1) * 0.07, y: 0, z: (Math.floor(i / 3) - 0.5) * 0.09 });
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      for (let t = 0.25; t <= 1; t += 0.25) pts.push({ x: sx * arm * t, y: 0, z: sz * arm * t });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        pts.push({ x: sx * arm + Math.cos(a) * 0.1, y: 0, z: sz * arm + Math.sin(a) * 0.1 * 0.52 });
      }
    }
    return pts;
  })();

  const carTemplate = [
    { x: -0.08, y: 0, z: -0.05 }, { x: 0.08, y: 0, z: -0.05 }, { x: 0, y: 0, z: -0.05 },
    { x: -0.08, y: 0, z: 0.05 }, { x: 0.08, y: 0, z: 0.05 }, { x: 0, y: 0, z: 0.05 },
    { x: 0, y: 0.05, z: 0 },
  ];

  function render(time: number, poster = false) {
    if (ctx.isContextLost?.()) return false;
    const drift = compact || poster ? 0 : Math.min(3, scale * 0.035);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!poster) {
      ctx.fillStyle = BLUE;
      for (const { opacity, size, travel, particles } of ambientField) {
        ctx.globalAlpha = opacity;
        for (let i = 0; i < particles.length; i += particleStep) {
          const p = particles[i];
          const x = p.x + Math.sin(time * 0.16 + p.phase) * ambientDrift * travel;
          const y = p.y + Math.sin(time * 0.28 - p.phase) * ambientSwell * travel;
          ctx.fillRect(x, y, size, size);
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.translate(drift * Math.sin(time / LOOP_SECONDS * TAU), drift * Math.sin(time / LOOP_SECONDS * TAU * 2) * 0.55);

    // Drone position/clock computed up front -- reused by the field of
    // view, the per-building illumination lookup, and the drone itself.
    const assembleP = clamp(time / DRONE_ASSEMBLE);
    const flightClock = Math.max(0, time - DRONE_ASSEMBLE);
    const loopTime = flightClock % LOOP_SECONDS;
    const ground = along(city.route, loopTime / LOOP_SECONDS);
    const hover = assembleP >= 1 ? Math.sin(time * 2) * 0.03 : 0;
    const droneWorld = point(ground.x, ground.z);
    const spin = time * 6;
    const droneCenter = project(droneWorld.x, FLIGHT_HEIGHT + hover, droneWorld.z);

    ctx.lineWidth = 0.75;
    ctx.strokeStyle = GRID_COLOR;
    ctx.globalAlpha = 0.72;
    ctx.stroke(grid);
    ctx.globalAlpha = 1;

    // A translucent field of view projected on the ground beneath the
    // drone, with a lightweight scan line sweeping across it. Simple
    // geometry only -- four projected corners and one segment, no
    // raycasting -- faded in alongside the drone's own assembly.
    if (assembleP > 0.05) {
      const corners = [
        project(droneWorld.x - FOOT.x, 0, droneWorld.z - FOOT.z),
        project(droneWorld.x + FOOT.x, 0, droneWorld.z - FOOT.z),
        project(droneWorld.x + FOOT.x, 0, droneWorld.z + FOOT.z),
        project(droneWorld.x - FOOT.x, 0, droneWorld.z + FOOT.z),
      ];
      const footPath = new Path2D();
      footPath.moveTo(corners[0].x, corners[0].y);
      for (const c of corners.slice(1)) footPath.lineTo(c.x, c.y);
      footPath.closePath();
      ctx.globalAlpha = assembleP;
      ctx.fillStyle = "rgba(61,139,255,0.1)";
      ctx.fill(footPath);
      ctx.strokeStyle = "rgba(127,195,255,0.4)";
      ctx.lineWidth = 0.9;
      ctx.stroke(footPath);

      const scanPhase = (time % SCAN_PERIOD) / SCAN_PERIOD;
      const u = scanPhase < 0.5 ? scanPhase * 2 : (1 - scanPhase) * 2;
      const lx = droneWorld.x - FOOT.x + u * FOOT.x * 2;
      const a = project(lx, 0, droneWorld.z - FOOT.z);
      const b = project(lx, 0, droneWorld.z + FOOT.z);
      ctx.strokeStyle = GLOW;
      ctx.globalAlpha = assembleP * 0.8;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Each building's illumination for this frame -- a flat lookup against
    // precomputed intervals, computed once and reused by both passes below.
    for (const building of buildings) {
      const localT = time - building.assembleAt;
      building.illum = localT >= ASSEMBLE_WINDOW ? illumAt(building.footprint, loopTime) : 0;
    }

    // Buildings: a faint structural outline fades in alongside the particle
    // scatter, guaranteeing the shape reads as "a building" at any density,
    // and brightens briefly as the drone's field of view passes over it.
    for (const building of buildings) {
      const localT = time - building.assembleAt;
      if (localT <= 0) continue;
      const base = Math.min(1, localT / ASSEMBLE_WINDOW) * 0.24;
      ctx.strokeStyle = building.illum > 0.3 ? BLUE : BASE_BLUE;
      ctx.lineWidth = 0.75;
      ctx.globalAlpha = Math.min(1, base + building.illum * 0.3);
      ctx.stroke(building.outline);
    }
    ctx.globalAlpha = 1;

    // Particles lerp in screen space from scatter -> final once, then
    // render as a flat cached draw for the rest of the session -- the
    // illumination pass is just a per-building alpha/color nudge on top,
    // not a re-animation.
    for (const building of buildings) {
      const localT = time - building.assembleAt;
      if (localT <= 0) continue;
      const settled = localT >= ASSEMBLE_WINDOW;
      const lit = building.illum > 0.3;
      for (let i = 0; i < building.particles.length; i += particleStep) {
        const p = building.particles[i];
        let x = p.fx, y = p.fy, alpha = 0.9;
        if (!settled) {
          const pp = clamp((localT - p.delay) / PARTICLE_DURATION);
          if (pp <= 0) continue;
          const e = smooth(pp);
          x = lerp(p.sx, p.fx, e);
          y = lerp(p.sy, p.fy, e);
          alpha = lerp(0.08, 0.9, e);
        }
        ctx.globalAlpha = Math.min(1, (p.accent ? alpha : alpha * 0.88) * (1 + building.illum * 0.25));
        ctx.fillStyle = p.accent ? (lit ? GLOW : BLUE) : (lit ? BLUE : BASE_BLUE);
        ctx.fillRect(x, y, dotSize, dotSize);
      }
    }
    ctx.globalAlpha = 1;

    // Cars: simple fixed loops, no detection/tracking -- ambient movement only.
    if (!compact) {
      for (const car of city.cars) {
        const cycle = (car.offset + time * car.pace) % (car.loop.length - 1);
        const place = along(car.loop, cycle / (car.loop.length - 1));
        ctx.fillStyle = MUTED;
        ctx.globalAlpha = 0.5;
        for (const p of carTemplate) {
          const s = project(place.x + p.x, p.y, place.z + p.z);
          ctx.fillRect(s.x, s.y, dotSize * 0.9, dotSize * 0.9);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Drone: assembles once at the route start, then cruises the loop
    // forever. A subtle hover bob and spinning rotor dots sell the flight.
    // A soft glow (one gradient fill, not per-particle) and a brighter
    // alpha than anything else in the scene keep it reading clearly above
    // the city rather than blending into it.
    const radius = Math.max(10, scale * 0.16);
    const glow = ctx.createRadialGradient(droneCenter.x, droneCenter.y, 0, droneCenter.x, droneCenter.y, radius);
    glow.addColorStop(0, "rgba(167,214,255,0.48)");
    glow.addColorStop(1, "rgba(127,195,255,0)");
    ctx.globalAlpha = assembleP;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(droneCenter.x, droneCenter.y, radius, 0, TAU);
    ctx.fill();

    for (const p of droneTemplate) {
      const wx = p.x + (p.x !== 0 || p.z !== 0 ? Math.cos(spin * 3 + p.z * 4) * 0.004 : 0);
      const s = project(droneWorld.x + wx, FLIGHT_HEIGHT + hover + p.y, droneWorld.z + p.z);
      let x = s.x, y = s.y, alpha = 0.97;
      if (assembleP < 1) {
        // Fall-in to the start position, same lerp trick as buildings.
        const start = project(droneWorld.x, FLIGHT_HEIGHT + 1.6, droneWorld.z);
        const e = smooth(assembleP);
        x = lerp(start.x, s.x, e);
        y = lerp(start.y, s.y, e);
        alpha = lerp(0.1, 0.97, e);
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = GLOW;
      ctx.fillRect(x, y, dotSize * 1.15, dotSize * 1.15);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    return true;
  }

  return { render, setQuality };
}

// A moment after the first full lap -- buildings fully formed, drone mid
// flight -- used to render the static poster fallback.
export const POSTER_TIME = DRONE_ASSEMBLE + LOOP_SECONDS * 0.42;
export const POSTER_SEED = 724031;
