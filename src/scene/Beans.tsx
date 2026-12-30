import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGame } from '../store';
import { Box, Cyl, Label, M, Part, clamp, still } from './parts';

function beanGeometry(robusta: boolean) {
  const g = new THREE.SphereGeometry(1, 128, 96), p = g.attributes.position, col: number[] = [], c = new THREE.Color();
  const base = new THREE.Color(robusta ? '#6b3a20' : '#8a4b26'), line = new THREE.Color(robusta ? '#a8713f' : '#d9a15f');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i); let z = p.getZ(i), k = 0;
    if (z > 0) { // flat side with the crease: curved on arabica, straight on robusta
      const bend = robusta ? 0 : 0.13 * Math.sin(y * 3);
      k = Math.exp(-(((x - bend) / 0.075) ** 2)) * clamp((1 - Math.abs(y)) * 5, 0, 1);
      z = z * 0.42 - 0.17 * k;
    } else z *= 0.72;
    p.setXYZ(i, x * (robusta ? 0.95 : 0.84), y * (robusta ? 1.02 : 1.25), z);
    c.copy(base).lerp(line, k * 0.85); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
const beanM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });

export function Beans() {
  const show = useGame(g => g.mode === 'learn' && g.ch === 0);
  const pair = useRef<(THREE.Mesh | null)[]>([]), geo = useMemo(() => [beanGeometry(false), beanGeometry(true)], []);
  useFrame(({ clock }) => pair.current.forEach((b, i) => { if (b) b.rotation.y = still ? 0.2 : Math.sin(clock.elapsedTime * 0.7 + i) * 0.55; }));
  return <>{geo.map((g, i) => <group key={i} position-x={i ? 1.55 : -1.55}>
    <Part ref={b => { pair.current[i] = b; }} m={beanM} geometry={g} position-y={2} />
    <Cyl m={M.enamel} a={[1.05, 1.15, 0.35]} position-y={0.175} />
    {show && <Label k={i ? 'robusta' : 'arabica'} at={[0, i ? 3.45 : 3.65, 0]} />}
  </group>)}</>;
}

export function Grinder() {
  const beans = useRef<THREE.InstancedMesh>(null!), n = 190;
  useLayoutEffect(() => {
    const q = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const y = Math.random(), r = (0.36 + y * 0.32) * Math.sqrt(Math.random()), a = Math.random() * 7;
      q.position.set(Math.cos(a) * r, 3.15 + y, Math.sin(a) * r); q.rotation.set(a, y * 6, i); q.scale.set(0.08, 0.11, 0.06); q.updateMatrix(); beans.current.setMatrixAt(i, q.matrix);
    }
    beans.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <group position={[3.59, 0, -0.4]} scale={0.74}>
    <Box m={M.red} s={[1.5, 3, 1.7]} r={0.18} position-y={1.5} />
    <Cyl m={M.glass} a={[0.85, 0.42, 1.5]} position-y={3.8} /><Cyl m={M.dark} a={[0.9, 0.9, 0.14]} position-y={4.6} />
    <Cyl m={M.dark} a={[0.2, 0.14, 0.5]} position={[0, 2.35, 0.95]} /><Box m={M.dark} s={[1.1, 0.1, 0.9]} r={0.04} position={[0, 0.3, 1.15]} />
    <instancedMesh ref={beans} args={[undefined, undefined, n]} material={M.bean} frustumCulled={false}><sphereGeometry args={[1, 10, 8]} /></instancedMesh>
  </group>;
}
