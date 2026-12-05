import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, GridHelper, Group,
  Line, LineBasicMaterial, OrthographicCamera, Points, Scene, ShaderMaterial,
  Vector2, Vector3, WebGLRenderer,
} from "three";
import { buildParticleForms } from "./particle-forms";

const MORPH_SECONDS = 1.35;
const eased = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

const vertexShader = /* glsl */ `
  attribute vec3 target;
  uniform float morph;
  uniform float time;
  uniform float pixelRatio;
  uniform float scale;
  uniform float aspect;
  uniform float pointerAmount;
  uniform vec2 pointer;
  varying float alpha;
  varying float accent;

  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    float id = float(gl_VertexID);
    float seed = hash(id + 1.0);
    vec3 point = mix(position, target, morph);
    float drift = 4.0 * morph * (1.0 - morph);
    point += drift * 0.23 * vec3(sin(id * 0.13), cos(id * 0.17), sin(id * 0.19));
    vec4 viewPoint = modelViewMatrix * vec4(point, 1.0);
    vec4 clip = projectionMatrix * viewPoint;
    vec2 delta = clip.xy - pointer;
    delta.x *= aspect;
    float radius = length(delta);
    float influence = (1.0 - smoothstep(0.025, 0.36, radius)) * pointerAmount;
    clip.xy += vec2(delta.x / aspect, delta.y) * influence * (0.5 + seed);
    gl_Position = clip;
    gl_PointSize = pixelRatio * scale * mix(0.75, 2.15, seed);
    alpha = mix(0.30, 0.88, hash(id + 29.0)) * (0.96 + 0.04 * sin(time * 1.4 + id));
    accent = step(0.87, seed);
  }
`;

const fragmentShader = /* glsl */ `
  varying float alpha;
  varying float accent;
  void main() {
    float radius = length(gl_PointCoord - vec2(0.5));
    float falloff = 1.0 - smoothstep(0.18, 0.5, radius);
    vec3 color = mix(vec3(0.89, 0.94, 0.96), vec3(0.29, 0.77, 0.96), accent);
    gl_FragColor = vec4(color, alpha * falloff);
  }
`;

const paths = [
  [[-2.55, -1.28, 1.2], [-1.42, -1.28, 1.2], [-0.98, -1.28, 0.72], [0.48, -1.28, 0.72], [1.58, -1.28, -0.42], [2.55, -1.28, -0.42]],
  [[-2.35, -1.13, 1.76], [2.18, -1.13, 1.76], [2.18, -1.13, -1.78], [-2.35, -1.13, -1.78], [-2.35, -1.13, 1.76]],
  [[-2.78, -1.28, 1.35], [-1.8, -1.28, 1.35], [-0.82, -1.28, 1.08], [0.42, -1.28, 1.08], [1.35, -1.28, 0.73], [2.78, -1.28, 0.73]],
  [[-1.15, -1.26, 0], [-0.45, -1.26, 0], [1.65, -1.26, 0], [1.65, -0.5, 0]],
];

export function createParticleScene(canvas: HTMLCanvasElement, compact: boolean) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-3, 3, 2, -2, 0.1, 40);
  camera.position.set(5, 3.45, 7.5);
  camera.lookAt(0, -0.12, 0);
  const group = new Group();
  scene.add(group);

  const count = compact ? 8000 : 12000;
  const forms = buildParticleForms(count);
  const from = new BufferAttribute(forms[0].slice(), 3).setUsage(DynamicDrawUsage);
  const to = new BufferAttribute(forms[0].slice(), 3).setUsage(DynamicDrawUsage);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", from);
  geometry.setAttribute("target", to);
  const uniforms = {
    morph: { value: 0 },
    time: { value: 0 },
    pixelRatio: { value: 1 },
    scale: { value: 1 },
    aspect: { value: 1 },
    pointerAmount: { value: 0 },
    pointer: { value: new Vector2() },
  };
  const material = new ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    transparent: true, depthWrite: false,
  });
  const cloud = new Points(geometry, material);
  cloud.frustumCulled = false;
  group.add(cloud);

  const floor = new GridHelper(8, 32, 0x223846, 0x273640);
  floor.position.y = -1.36;
  floor.material.transparent = true;
  floor.material.opacity = 0.29;
  scene.add(floor);
  const routes = paths.map((path) => {
    const route = new Line(
      new BufferGeometry().setFromPoints(path.map(([x, y, z]) => new Vector3(x, y, z))),
      new LineBasicMaterial({ color: 0x57b7e9, transparent: true, depthWrite: false, opacity: 0 }),
    );
    group.add(route);
    return route;
  });

  let active = 0;
  let progress = 1;
  let time = 0;
  const pointer = new Vector2();
  let pointerActive = false;
  const routeOpacity = [0.62, 0, 0, 0];

  function select(index: number, immediate = false) {
    if (immediate) {
      from.array.set(forms[index]);
      progress = 1;
      uniforms.morph.value = 1;
      routeOpacity.forEach((_, i) => { routeOpacity[i] = i === index ? 0.62 : 0; });
    } else {
      if (index === active) return;
      const previous = from.array;
      const target = forms[active];
      if (progress === 1) {
        previous.set(target);
      } else if (progress > 0) {
        // Start at the visible shape, including the shader's transition drift.
        const current = eased(progress);
        const drift = 0.92 * current * (1 - current);
        for (let i = 0; i < count; i++) {
          const offset = i * 3;
          previous[offset] += (target[offset] - previous[offset]) * current + Math.sin(i * 0.13) * drift;
          previous[offset + 1] += (target[offset + 1] - previous[offset + 1]) * current + Math.cos(i * 0.17) * drift;
          previous[offset + 2] += (target[offset + 2] - previous[offset + 2]) * current + Math.sin(i * 0.19) * drift;
        }
      }
      progress = 0;
      uniforms.morph.value = 0;
    }
    from.needsUpdate = true;
    to.array.set(forms[index]);
    to.needsUpdate = true;
    active = index;
  }

  function resize(width: number, height: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.35 : 1.65);
    const aspect = width / height;
    const halfHeight = Math.max(1.94, 2.62 / aspect);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    uniforms.pixelRatio.value = ratio;
    uniforms.aspect.value = aspect;
    uniforms.scale.value = Math.max(0.75, Math.min(1.55, width / 520));
  }

  function render(dt: number) {
    time += dt;
    const damping = 1 - Math.exp(-dt * 7);
    progress = Math.min(1, progress + dt / MORPH_SECONDS);
    uniforms.morph.value = eased(progress);
    uniforms.time.value = time;
    uniforms.pointer.value.lerp(pointer, damping);
    uniforms.pointerAmount.value += (Number(pointerActive) - uniforms.pointerAmount.value) * damping;
    group.rotation.y = -0.12 + Math.sin(time * 0.32) * 0.18;
    routes.forEach((route, i) => {
      routeOpacity[i] += ((i === active ? 0.62 : 0) - routeOpacity[i]) * damping;
      route.material.opacity = routeOpacity[i];
    });
    renderer.render(scene, camera);
  }

  return {
    resize, select, render,
    point(x: number, y: number) {
      pointer.set(x, y);
      if (!pointerActive) uniforms.pointer.value.copy(pointer);
      pointerActive = true;
    },
    release(immediate = false) {
      pointerActive = false;
      if (immediate) uniforms.pointerAmount.value = 0;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      routes.forEach((route) => {
        route.geometry.dispose();
        route.material.dispose();
      });
      renderer.dispose();
    },
  };
}
