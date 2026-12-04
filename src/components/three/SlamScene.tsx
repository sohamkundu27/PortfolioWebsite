"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import trajectoryData from "../../../public/data/slam-trajectory.json";
import fieldData from "../../../public/data/hero-point-field.json";

const LOOP_SECONDS = 48;

function CameraRig({ path }: { path: THREE.Vector3[] }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(path, false, "catmullrom", 0.2), [path]);

  useFrame(({ camera, clock }) => {
    const t = (clock.getElapsedTime() % LOOP_SECONDS) / LOOP_SECONDS;
    const aheadT = Math.min(1, t + 0.045);
    const pos = curve.getPointAt(t);
    const lookAhead = curve.getPointAt(aheadT);

    camera.position.set(pos.x, pos.y + 2.4, pos.z + 3.2);
    camera.lookAt(lookAhead.x, lookAhead.y + 0.4, lookAhead.z);
  });

  return null;
}

function TrajectoryLine({ points }: { points: THREE.Vector3[] }) {
  return (
    <Line
      points={points}
      color="#ff6a1a"
      lineWidth={1.4}
      transparent
      opacity={0.85}
    />
  );
}

function PointField({ points }: { points: THREE.Vector3[] }) {
  const positions = useMemo(() => {
    const arr = new Float32Array(points.length * 3);
    points.forEach((p, i) => {
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    });
    return arr;
  }, [points]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#e8e6e1" size={0.045} sizeAttenuation transparent opacity={0.55} />
    </points>
  );
}

export function SlamScene() {
  const trajectory = useMemo(
    () => (trajectoryData.points as number[][]).map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    []
  );
  const field = useMemo(
    () => (fieldData.points as number[][]).map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    []
  );

  const fogColor = useRef(new THREE.Color("#0a0b0c"));

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 55, near: 0.1, far: 100 }}
      style={{ pointerEvents: "none" }}
    >
      <fog attach="fog" args={[fogColor.current, 8, 32]} />
      <ambientLight intensity={0.6} />
      <TrajectoryLine points={trajectory} />
      <PointField points={field} />
      <CameraRig path={trajectory} />
    </Canvas>
  );
}

export default SlamScene;
