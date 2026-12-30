import { Html } from '@react-three/drei';
import { useThree, type ThreeElements } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Key } from '../i18n';
import { useT } from '../store';

export const { clamp, lerp } = THREE.MathUtils;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const COLORS = { wall: '#f4bd3a', counter: '#d63e2a', enamel: '#fdf6ea', brown: '#3a1d14', inset: '#46231a', crema: '#c98a45', coffee: '#2a100a' };

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o });
export const M = {
  enamel: std(COLORS.enamel, { roughness: 0.28 }),
  steel: std('#c9ccd1', { metalness: 0.9, roughness: 0.25 }),
  steel2: std('#c9ccd1', { metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide }),
  dark: std('#2b2523', { roughness: 0.6 }),
  copper: std('#d9824f', { metalness: 0.85, roughness: 0.28 }),
  red: std(COLORS.counter, { roughness: 0.4 }),
  wood: std('#8a4a2a', { roughness: 0.6 }),
  brown: std(COLORS.brown, { roughness: 0.8 }),
  soil: std('#2a130b', { roughness: 1 }),
  bean: std('#6b3a20'),
  wall: std(COLORS.wall, { roughness: 1, envMapIntensity: 0.6 }),
  coffee: std(COLORS.coffee, { roughness: 0.2 }),
  crema: std(COLORS.crema, { roughness: 0.7 }),
  stream: std('#7a3d18', { roughness: 0.25 }),
  water: std('#58b9dc', { transparent: true, opacity: 0.6, roughness: 0.1 }),
  glass: std('#ffffff', { transparent: true, opacity: 0.17, roughness: 0.04, depthWrite: false, side: THREE.DoubleSide }),
  pipe: std('#ffffff', { transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }),
};

type MeshProps = Omit<ThreeElements['mesh'], 'material' | 'geometry'> & { m: THREE.Material; flat?: boolean };

/** A mesh with the shared shadow rules: glass and water neither cast nor receive. */
export function Part({ m, flat, ...p }: MeshProps & { geometry?: THREE.BufferGeometry }) {
  return <mesh material={m} castShadow={!flat && !m.transparent} receiveShadow={!m.transparent} {...p} />;
}
export const Cyl = ({ a, ...p }: MeshProps & { a: ConstructorParameters<typeof THREE.CylinderGeometry> }) => (
  <Part {...p}><cylinderGeometry args={[a[0], a[1], a[2], a[3] ?? 48, a[4], a[5], a[6], a[7]]} /></Part>);
export function Box({ s, r = 0.1, ...p }: MeshProps & { s: [number, number, number]; r?: number }) {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 4, r), [s[0], s[1], s[2], r]);
  return <Part {...p} geometry={g} />;
}
/** Text pinned to a 3D point. Waits for the canvas events: drei's Html loses its content if their target changes after it mounts. */
export function Tag({ at, text }: { at: [number, number, number]; text: string }) {
  const ready = useThree(s => !!s.events.connected);
  return ready ? <Html position={at} center zIndexRange={[5, 0]} className="tag">{text}</Html> : null;
}
export function Label({ k, at }: { k: Key; at: [number, number, number] }) {
  const { t } = useT();
  return <Tag at={at} text={t(k)} />;
}
