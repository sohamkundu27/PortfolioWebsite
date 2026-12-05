import { Vector3 } from "three";

type Point = [number, number, number];
type Sample = (random: () => number) => Point;
type Part = { weight: number; sample: Sample };

const TAU = Math.PI * 2;

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

class Form {
  private parts: Part[] = [];
  private total = 0;

  private add(weight: number, sample: Sample) {
    this.total += weight;
    this.parts.push({ weight: this.total, sample });
  }

  box(center: Point, size: Point, weight: number, edges = 0.25) {
    this.add(weight, (random) => {
      const point = size.map((length) => (random() - 0.5) * length);
      const axis = Math.floor(random() * 3);
      point[axis] = size[axis] * (random() < 0.5 ? -0.5 : 0.5);
      if (random() < edges) {
        const second = (axis + 1 + Math.floor(random() * 2)) % 3;
        point[second] = size[second] * (random() < 0.5 ? -0.5 : 0.5);
      }
      return [center[0] + point[0], center[1] + point[1], center[2] + point[2]];
    });
  }

  tube(from: Point, to: Point, radius: number, weight: number, endRadius = radius) {
    const direction = new Vector3(...to).sub(new Vector3(...from));
    const unit = direction.clone().normalize();
    const ref = Math.abs(unit.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const u = ref.cross(unit).normalize();
    const v = unit.clone().cross(u);
    this.add(weight, (random) => {
      const angle = random() * TAU;
      const cap = random() < 0.15;
      const t = cap ? Number(random() > 0.5) : random();
      const r = (radius + t * (endRadius - radius)) * (cap ? Math.sqrt(random()) : 1);
      const a = Math.cos(angle) * r;
      const b = Math.sin(angle) * r;
      return [
        from[0] + direction.x * t + u.x * a + v.x * b,
        from[1] + direction.y * t + u.y * a + v.y * b,
        from[2] + direction.z * t + u.z * a + v.z * b,
      ];
    });
  }

  quad(a: Point, b: Point, c: Point, d: Point, weight: number) {
    this.add(weight, (random) => {
      const u = random();
      const v = random();
      const blend = (i: number) => (1 - v) * (a[i] + (b[i] - a[i]) * u) + v * (d[i] + (c[i] - d[i]) * u);
      return [blend(0), blend(1), blend(2)];
    });
  }

  sample(count: number, seed: number) {
    const random = seededRandom(seed);
    const points = Array.from({ length: count }, () => {
      const value = random() * this.total;
      const part = this.parts.find(({ weight }) => value < weight)!;
      const point = part.sample(random);
      for (let i = 0; i < 3; i++) point[i] += (random() - 0.5) * 0.028;
      return point;
    });
    // Match points in spatial order so short local movements remain coherent during morphs.
    const keys = points.map((point) => {
      const q = point.map((v) => Math.max(0, Math.min(255, Math.round((v + 3) * 42.5))));
      let key = 0;
      for (let i = 0; i < 8; i++) {
        for (let axis = 0; axis < 3; axis++) key |= ((q[axis] >> i) & 1) << (i * 3 + axis);
      }
      return { point, key };
    });
    keys.sort((a, b) => a.key - b.key);
    const positions = new Float32Array(count * 3);
    keys.forEach(({ point }, i) => positions.set(point, i * 3));
    return positions;
  }
}

function quadcopter() {
  const form = new Form();
  form.box([0, 0.18, 0], [1.15, 0.33, 0.75], 15);
  form.box([0, 0.39, 0.06], [0.81, 0.16, 0.57], 5);
  form.box([0, -0.22, 0.32], [0.46, 0.3, 0.36], 4);
  form.tube([0, -0.22, 0.48], [0, -0.22, 0.62], 0.11, 3);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const motor: Point = [x * 1.53, 0.22, z * 0.98];
      form.tube([x * 0.36, 0.19, z * 0.25], motor, 0.106, 9, 0.074);
      form.tube(motor, [motor[0], 0.55, motor[2]], 0.2, 6);
      // Thin outer rings and opposing blades make each rotor read clearly from above.
      form.tube([motor[0], 0.55, motor[2]], [motor[0], 0.57, motor[2]], 0.57, 5);
      for (const sign of [-1, 1]) {
        const dx = sign * x * 0.52;
        const dz = sign * 0.22;
        form.quad([motor[0], 0.56, motor[2] - 0.07], [motor[0] + dx, 0.56, motor[2] + dz - 0.04],
          [motor[0] + dx, 0.56, motor[2] + dz + 0.04], [motor[0], 0.56, motor[2] + 0.07], 5);
      }
    }
    form.tube([x * 0.37, 0, -0.24], [x * 0.55, -0.55, -0.52], 0.04, 2);
    form.tube([x * 0.37, 0, 0.24], [x * 0.55, -0.55, 0.52], 0.04, 2);
    form.tube([x * 0.55, -0.55, -0.64], [x * 0.55, -0.55, 0.64], 0.045, 3);
  }
  return form;
}

function city() {
  const form = new Form();
  const buildings = [
    [-1.72, -0.93, 0.68, 1.45, 0.6], [-0.64, -1.15, 0.75, 2.22, 0.66],
    [0.38, -1.21, 0.63, 1.37, 0.52], [1.52, -0.91, 0.65, 1.82, 0.7],
    [-1.72, 0.48, 0.59, 1.03, 0.58], [-0.84, 0.71, 0.64, 1.32, 0.8],
    [0.68, 0.44, 0.62, 1.65, 0.62], [1.55, 0.65, 0.62, 0.88, 0.6],
    [-1.46, 1.46, 0.65, 0.57, 0.39], [0.99, 1.53, 0.81, 0.68, 0.37],
  ];
  for (const [x, z, w, height, depth] of buildings) {
    form.box([x, height / 2 - 1.15, z], [w, height, depth], height * 9, 0.55);
    for (let y = -0.9; y < height - 1.24; y += 0.23) {
      form.box([x, y, z], [w + 0.015, 0.011, depth + 0.015], 1.25, 0.75);
    }
  }
  for (const x of [-2.15, -0.14, 0.14, 2.12]) form.box([x, -1.13, 0], [0.025, 0.01, 3.55], 4);
  for (const z of [-1.75, -0.23, 0.03, 1.78]) form.box([0, -1.13, z], [4.38, 0.01, 0.022], 4);
  return form;
}

function vehicle() {
  const form = new Form();
  // Longitudinal cross sections for the bumpers, hood, cabin and rear deck.
  const sections = [
    [-2.05, -0.44, 0.78, 0.01], [-1.76, -0.48, 0.91, 0.26],
    [-0.88, -0.55, 0.91, 0.38], [-0.35, -0.57, 0.92, 0.89],
    [0.66, -0.57, 0.92, 0.89], [1.27, -0.53, 0.9, 0.44],
    [1.83, -0.47, 0.87, 0.27], [2.06, -0.41, 0.76, 0.10],
  ];
  const rings = sections.map(([x, bottom, width, top]) => {
    const shoulder = Math.min(0.24, top - 0.025);
    const upper = width * (top > 0.5 ? 0.69 : 0.93);
    return [[x, bottom, -width * 0.91], [x, shoulder, -width], [x, top, -upper],
      [x, top, upper], [x, shoulder, width], [x, bottom, width * 0.91]] as Point[];
  });
  for (let i = 1; i < rings.length; i++) {
    for (let face = 0; face < 5; face++) {
      // Leave the window faces sparse so the cabin reads separately from the bodywork.
      const glazing = (i >= 3 && i <= 5 && (face === 1 || face === 3)) || ((i === 3 || i === 5) && face === 2);
      form.quad(rings[i - 1][face], rings[i][face], rings[i][face + 1], rings[i - 1][face + 1], glazing ? 1.3 : 3.9);
    }
  }
  for (const x of [-1.29, 1.3]) {
    for (const z of [-1, 1]) {
      form.tube([x, -0.52, z * 0.72], [x, -0.52, z * 0.98], 0.45, 12);
      form.tube([x, -0.52, z * 0.99], [x, -0.52, z * 1.02], 0.24, 4);
    }
  }
  for (const z of [-0.56, 0.56]) form.box([-2.02, -0.09, z], [0.08, 0.09, 0.39], 3);
  form.tube([0.1, 0.89, 0], [0.1, 1.06, 0], 0.24, 7);
  return form;
}

function arm() {
  const form = new Form();
  const shoulder: Point = [-1.15, -0.45, 0];
  const elbow: Point = [-0.45, 1.12, 0];
  const wrist: Point = [1.07, 0.64, 0];
  const tip: Point = [1.55, -0.02, 0];
  form.box([-1.15, -1.03, 0], [1.36, 0.23, 1.29], 16);
  form.tube([-1.15, -0.95, 0], shoulder, 0.44, 17, 0.32);
  form.tube(shoulder, elbow, 0.22, 24, 0.17);
  form.tube(elbow, wrist, 0.22, 24, 0.13);
  form.tube(wrist, tip, 0.14, 13, 0.1);
  for (const [x, y] of [shoulder, elbow, wrist]) {
    form.tube([x, y, -0.29], [x, y, 0.29], 0.27, 13);
    form.tube([x, y, 0.29], [x, y, 0.34], 0.14, 3);
  }
  form.box([1.55, -0.08, 0], [0.27, 0.17, 0.52], 6);
  for (const z of [-1, 1]) {
    form.tube([1.56, -0.11, z * 0.22], [1.65, -0.42, z * 0.27], 0.055, 4);
    form.tube([1.65, -0.42, z * 0.27], [1.68, -0.5, z * 0.14], 0.045, 3);
  }
  return form;
}

export function buildParticleForms(count: number) {
  return [quadcopter(), city(), vehicle(), arm()].map((form, index) => form.sample(count, 420 + index * 19));
}
