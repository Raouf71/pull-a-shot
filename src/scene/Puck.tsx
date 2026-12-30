import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { IDEAL, puck } from '../sim';
import { live, useGame } from '../store';
import { Cyl, M, Part, clamp, lerp, still } from './parts';

const R = 1.5, MAX = 3200, DROPS = 320, ROOF = 1.7, TAU = Math.PI;
/** Back half of a cylinder, open toward the viewer. */
const half = (r1: number, r2: number, h: number, open = false) => [r1, r2, h, 64, 1, open, Math.PI / 2, TAU] as ConstructorParameters<typeof THREE.CylinderGeometry>;

interface Look { grind: number; dose: number; even: number; press: number; tilt: number; front: number; flow: number; sev: number; tool: null | 'wdt' | 'tamp'; shower: boolean }
const BASE: Look = { grind: 3, dose: 18, even: 1, press: 1, tilt: 0, front: 0, flow: 0, sev: 0, tool: null, shower: true };

/** What the puck should look like right now, from the lesson or the running shot. */
function look(prepTime: number): Look {
  const g = useGame.getState(), s = live.shot, shot = { front: s?.front ?? 0, flow: s?.flow ?? 0, sev: s?.chan ?? 0 };
  if (g.mode === 'play') return { ...BASE, ...shot, grind: g.cfg.grind, dose: g.cfg.dose, even: g.cfg.wdt ? 1 : 0.45, press: Math.min(1, 0.35 + g.cfg.tamp / 23), tilt: g.cfg.level ? 0 : 1 };
  if (g.ch === 2) return { ...BASE, grind: g.grind, front: 1, flow: Math.min(8, puck({ ...IDEAL, grind: g.grind }).flow) };
  if (g.ch === 3) {
    const e = still ? 1 : clamp(prepTime / 2.2, 0, 1), k = e * e * (3 - 2 * e);
    return { ...BASE, shower: false, ...([{ even: 0, press: 0 }, { even: k, press: 0, tool: 'wdt' }, { press: k, tool: 'tamp' }] as Partial<Look>[])[g.prep] };
  }
  if (g.ch === 5) return { ...BASE, front: 1, flow: 2.2, sev: g.tunnel ? 0.8 : 0 };
  return { ...BASE, ...shot };
}

const channelX = (y: number) => 0.55 + 0.13 * Math.sin(y * 5);
/** Height of the bed at x: lumpy when unstirred, sloped when tamped at an angle. */
function bed(s: Look, x: number) {
  const h = 1.12 * s.dose / 18 * lerp(1.22, 1, s.press), lump = 1 - s.even;
  return h * (1 + s.tilt * x * 0.13) + lump * (0.2 * Math.cos(x * 1.5) + 0.07 * Math.sin(x * 11) + 0.05 * Math.sin(x * 23 + 1));
}
const col = (c: string) => new THREE.Color(c);
const DRY = col('#85502f'), WET = col('#57291a'), SPENT = col('#d9ae78'), BLUE = col('#6fd0f0'), AMBER = col('#f0a040'), BROWN = col('#7a3a18');

export function Puck() {
  const grains = useRef<THREE.InstancedMesh>(null!), drops = useRef<THREE.InstancedMesh>(null!), body = useRef<THREE.Mesh>(null!), back = useRef<THREE.Mesh>(null!);
  const shower = useRef<THREE.Group>(null!), pool = useRef<THREE.Mesh>(null!), wdt = useRef<THREE.Group>(null!), tamper = useRef<THREE.Group>(null!);
  const mem = useMemo(() => ({
    rnd: Array.from({ length: MAX }, () => [Math.random(), Math.random(), Math.random(), Math.random()]),
    drop: Array.from({ length: DROPS }, () => ({ u: Math.random(), v: Math.random(), k: 0.7 + Math.random() * 0.6 })),
    q: new THREE.Object3D(), c: new THREE.Color(), key: '', prep: -1, prepTime: 0, T: 0,
  }), []);

  function layout(s: Look) {
    const { q, c, rnd } = mem, size = 0.034 + 0.0088 * (s.grind - 1), n = Math.min(MAX, Math.round(4.8 * bed(s, 0) / (size * size)));
    const low = Math.max(0.05, Math.min(bed(s, -R), bed(s, R), bed(s, 0)) - 0.03);
    body.current.scale.y = back.current.scale.y = low; body.current.position.y = back.current.position.y = low / 2;
    for (let i = 0; i < MAX; i++) {
      const [a, b, d, e] = rnd[i], top = i % 4 === 0, x = (a * 2 - 1) * (R - 0.05), H = bed(s, x);
      const y = top ? H - 0.01 : b * H, z = top ? -d * Math.sqrt(R * R - x * x) * 0.97 : -0.05 + d * 0.07;
      const off = Math.abs(x - channelX(y)), gone = i >= n || (s.sev > 0 && off < 0.05 + 0.13 * s.sev);
      q.position.set(x, y, z); q.rotation.set(a * 9, b * 9, e * 9); q.scale.setScalar(gone ? 0 : size * (0.65 + e * 0.7)); q.updateMatrix(); grains.current.setMatrixAt(i, q.matrix);
      const wet = s.front > 0 && y > H * (1 - s.front * (1.02 + 0.08 * Math.sin(x * 6)));
      c.copy(wet ? WET : DRY); if (wet && s.sev > 0 && off < 0.32) c.lerp(SPENT, 0.6);
      c.offsetHSL(0, 0, (e - 0.5) * 0.09); grains.current.setColorAt(i, c);
    }
    grains.current.instanceMatrix.needsUpdate = true; grains.current.instanceColor!.needsUpdate = true;
  }

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), g = useGame.getState(), { q, c } = mem; mem.T += dt;
    const prep = g.mode === 'learn' && g.ch === 3 ? g.prep : -1; if (prep !== mem.prep) { mem.prep = prep; mem.prepTime = 0; } mem.prepTime += dt;
    const s = look(mem.prepTime), key = [s.grind, s.dose, s.even.toFixed(2), s.press.toFixed(2), s.tilt, s.front.toFixed(2), s.sev.toFixed(1)].join();
    if (key !== mem.key) { mem.key = key; layout(s); }
    const h = bed(s, 0);
    shower.current.visible = s.shower; pool.current.visible = s.front > 0.01; pool.current.scale.y = Math.max(0.01, ROOF - h); pool.current.position.y = (ROOF + h) / 2;
    const pour = s.flow > 0 ? clamp(0.22 + s.flow * 0.2, 0.2, 1.3) : 0;
    mem.drop.forEach((d, i) => {
      const tunnel = s.sev > 0.03 && (i % 10) / 10 < 0.35 + 0.5 * s.sev;
      d.v += dt * pour * d.k * (tunnel ? 2.6 : s.sev > 0.03 ? 0.35 : 1); if (d.v > 1.45) { d.v = 0; d.u = Math.random(); }
      const y = h * (1 - d.v), out = d.v > 1; let x = tunnel ? channelX(y) + (d.u - 0.5) * 0.24 : (d.u * 2 - 1) * 1.4 + 0.04 * Math.sin(y * 16 + i);
      if (out) x = lerp(x, 0, Math.min(1, (d.v - 1) * 2.2));
      const r = s.flow > 0.02 && i < 90 + s.flow * 110 ? 0.026 + 0.012 * d.u : 0;
      q.position.set(x, out ? -0.1 - (d.v - 1) * 1.6 : y, 0.09 + (i % 5) * 0.012); q.rotation.set(0, 0, 0); q.scale.set(r, r * (tunnel ? 2.6 : 1.7), r); q.updateMatrix(); drops.current.setMatrixAt(i, q.matrix);
      c.copy(BLUE).lerp(AMBER, clamp(d.v * 1.3, 0, 1)); if (out) c.lerp(BROWN, 0.75); drops.current.setColorAt(i, c);
    });
    drops.current.instanceMatrix.needsUpdate = true; drops.current.instanceColor!.needsUpdate = true;
    wdt.current.visible = s.tool === 'wdt'; tamper.current.visible = s.tool === 'tamp';
    const a = still ? 0 : mem.T * 3; wdt.current.position.set(Math.cos(a) * 0.75, 0.08, -0.45 + Math.sin(a) * 0.3); tamper.current.position.y = h + (1 - s.press) * 1.1;
  });

  return <group position-y={1.7}>
    <Cyl m={M.steel2} a={half(R + 0.06, R + 0.02, 1.75, true)} position-y={0.78} /><Cyl m={M.steel} a={half(R + 0.02, R + 0.02, 0.07)} position-y={-0.06} />
    <Part m={M.steel} position-y={1.66} rotation-x={-Math.PI / 2}><torusGeometry args={[R + 0.09, 0.05, 12, 64, Math.PI]} /></Part>
    <group ref={shower}><Cyl m={M.steel} a={half(R - 0.05, R - 0.05, 0.1)} position-y={1.75} /><Cyl ref={pool} m={M.water} a={half(R - 0.03, R - 0.03, 1)} position-z={0.02} /></group>
    <Cyl ref={body} m={M.soil} a={half(R - 0.02, R - 0.02, 1)} /><Part ref={back} m={M.soil} position-z={-0.01}><planeGeometry args={[2 * R - 0.04, 1]} /></Part>
    <instancedMesh ref={grains} args={[undefined, undefined, MAX]} frustumCulled={false}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial roughness={0.9} flatShading /></instancedMesh>
    <instancedMesh ref={drops} args={[undefined, undefined, DROPS]} frustumCulled={false}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial roughness={0.15} /></instancedMesh>
    <group ref={wdt} visible={false}>
      <Cyl m={M.wood} a={[0.17, 0.2, 0.9]} position-y={2.2} /><Cyl m={M.steel} a={[0.42, 0.42, 0.1]} position-y={1.72} />
      {Array.from({ length: 8 }, (_, i) => <Cyl key={i} m={M.steel} a={[0.014, 0.014, 1.5, 6]} position={[Math.cos(i * TAU / 4) * 0.32, 0.97, Math.sin(i * TAU / 4) * 0.32]} />)}
    </group>
    <group ref={tamper} visible={false}>
      <Cyl m={M.steel} a={[R - 0.06, R - 0.06, 0.24, 64]} position-y={0.12} /><Cyl m={M.steel} a={[0.16, 0.3, 0.5]} position-y={0.45} />
      <Part m={M.red} position-y={1} scale-y={0.85}><sphereGeometry args={[0.42, 32, 24]} /></Part>
    </group>
  </group>;
}
