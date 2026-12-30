import { useFrame, type ThreeElements } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ORDERS, ORDER_KEYS } from '../sim';
import { useGame } from '../store';
import { Cyl, Label, M, Part, clamp, lerp } from './parts';

/** Follow the sloped glass wall: bottom ring gets radius lo, top ring hi. */
function taper(mesh: THREE.Mesh, lo: number, hi: number) {
  const p = mesh.geometry.attributes.position, unit = (mesh.userData.unit ??= p.array.slice()) as Float32Array;
  for (let i = 0; i < p.count; i++) { const k = unit[i * 3 + 1] > 0 ? hi : lo; p.setX(i, unit[i * 3] * k); p.setZ(i, unit[i * 3 + 2] * k); }
  p.needsUpdate = true;
}

type Props = ThreeElements['group'] & { r: number; h: number; level: () => { fill: number; foam: number }; surface?: { y: number } };

/** Glass cup. `level` is read every frame; `surface.y` reports the liquid height back. */
export function Cup({ r, h, level, surface, ...p }: Props) {
  const liquid = useRef<THREE.Mesh>(null!), foam = useRef<THREE.Mesh>(null!), last = useRef('');
  const shell = useMemo(() => new THREE.LatheGeometry(([[0, 0], [r * 0.7, 0], [r * 0.78, 0.05], [r, h], [r + 0.045, h], [r * 0.84, 0], [0, -0.02]] as const).map(a => new THREE.Vector2(...a)), 48), [r, h]);
  useFrame(() => {
    const { fill, foam: thick } = level(), key = fill.toFixed(4) + thick.toFixed(3);
    if (key === last.current) return; last.current = key;
    const R = (y: number) => lerp(r * 0.76, r * 0.98, clamp(y / h, 0, 1));
    const top = 0.05 + (h - 0.09) * clamp(fill, 0, 1), fh = Math.min((top - 0.05) * 0.5, 0.02 + thick), lh = Math.max(0.002, top - 0.05 - fh);
    liquid.current.visible = foam.current.visible = fill > 0.004;
    taper(liquid.current, R(0), R(0.05 + lh)); liquid.current.scale.y = lh; liquid.current.position.y = 0.05 + lh / 2;
    taper(foam.current, R(top - fh), R(top)); foam.current.scale.y = Math.max(0.001, fh); foam.current.position.y = top - fh / 2;
    if (surface) surface.y = top;
  });
  return <group {...p}>
    <Cyl ref={liquid} m={M.coffee} a={[1, 1, 1]} /><Cyl ref={foam} m={M.crema} a={[1, 1, 1]} />
    <Part m={M.glass} geometry={shell} />
    <Part m={M.glass} position={[r * 0.92, h * 0.55, 0]} rotation-z={-Math.PI / 2}><torusGeometry args={[h * 0.27, 0.045, 12, 32, Math.PI]} /></Part>
  </group>;
}

const X = { ristretto: -3, espresso: -1.2, lungo: 0.6, crema: 2.7 };
export function Drinks() {
  const show = useGame(g => g.mode === 'learn' && g.ch === 6);
  return <>{ORDER_KEYS.map(k => {
    const big = k === 'crema', o = ORDERS[k];
    return <group key={k} position={[X[k], 0, 0.3]}>
      <Cup r={big ? 0.95 : 0.64} h={big ? 1.4 : 1.1} position-y={0.12} level={() => ({ fill: o.target / o.cap, foam: 0.09 })} />
      <Cyl m={M.enamel} a={[big ? 1.2 : 0.88, 0.6, 0.1]} position-y={0.06} />
      {show && <Label k={big ? 'cremaCup' : k} at={[0, big ? 2.05 : 1.75, 0]} />}
    </group>;
  })}</>;
}
