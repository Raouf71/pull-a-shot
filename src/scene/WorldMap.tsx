import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { LANGS } from '../i18n';
import { BELT, ORIGINS } from '../origins';
import { useGame } from '../store';
import land from './land.json';
import { Box, Cyl, Label, M, Part, Tag, still } from './parts';

/** Degrees to scene units; latitude is stretched a little so the map is not too squat. */
const K = 0.0295, KY = 0.034, TOP = 0.2;
export const place = (lon: number, lat: number): [number, number] => [lon * K, 2.95 + (lat - 13) * KY];

const landM = new THREE.MeshStandardMaterial({ color: '#8a4a2a', roughness: 0.7 }), beltM = new THREE.MeshStandardMaterial({ color: '#f7cf6b', roughness: 0.9 });
const PIN = { arabica: M.red, robusta: M.dark, both: M.copper };

function continents() {
  const ring = (r: number[][]) => r.map(([lon, lat]) => new THREE.Vector2(...place(lon, lat)));
  const shapes = (land as number[][][][]).map(([outer, ...holes]) => { const s = new THREE.Shape(ring(outer)); s.holes.push(...holes.map(h => new THREE.Path(ring(h)))); return s; });
  return new THREE.ExtrudeGeometry(shapes, { depth: 0.1, bevelEnabled: false });
}

function Pin({ i }: { i: number }) {
  const o = ORIGINS[i], [x, y] = place(o.lon, o.lat), lang = useGame(g => g.lang), on = useGame(g => g.origin === i), live = useGame(g => g.mode === 'learn' && g.ch === 7);
  const [over, setOver] = useState(false), head = useRef<THREE.Group>(null!);
  useFrame(({ clock }, dt) => {
    const goal = (on ? 1.45 : over ? 1.25 : 1) * (on && !still ? 1 + 0.06 * Math.sin(clock.elapsedTime * 4) : 1);
    head.current.scale.setScalar(THREE.MathUtils.damp(head.current.scale.x, goal, 10, dt));
  });
  const hover = (v: boolean) => { setOver(v); document.body.style.cursor = v ? 'pointer' : ''; };
  return <group position={[x, y, TOP]}>
    <group ref={head}>
      <Cyl m={M.steel} a={[0.022, 0.006, 0.26, 12]} position-z={0.13} rotation-x={Math.PI / 2} />
      <Part m={PIN[o.kind]} position-z={0.3}><sphereGeometry args={[0.095, 24, 18]} /></Part>
    </group>
    {live && <mesh position-z={0.3} visible={false} onClick={e => { e.stopPropagation(); useGame.setState({ origin: on ? -1 : i }); }} onPointerOver={e => { e.stopPropagation(); hover(true); }} onPointerOut={() => hover(false)}><sphereGeometry args={[0.15, 8, 6]} /></mesh>}
    {live && (on || over) && <Tag at={[0, 0.32, 0.3]} text={o.country[LANGS.indexOf(lang)]} />}
  </group>;
}

export function WorldMap() {
  const geo = useMemo(continents, []), overview = useGame(g => g.mode === 'learn' && g.ch === 7 && g.origin < 0), [, y0] = place(0, BELT[0]), [, y1] = place(0, BELT[1]);
  return <group position-z={-0.6}>
    <Box m={M.dark} s={[11.2, 5.5, 0.16]} r={0.06} position={[0, 2.95, -0.06]} /><Box m={M.enamel} s={[10.9, 5.2, 0.16]} r={0.05} position={[0, 2.95, 0]} />
    <Part flat m={beltM} position={[0, (y0 + y1) / 2, 0.085]}><planeGeometry args={[10.88, y1 - y0]} /></Part>
    <Part m={landM} geometry={geo} position-z={TOP - 0.1} />
    {ORIGINS.map((o, i) => <Pin key={o.id} i={i} />)}
    {overview && <Label k="belt" at={[...place(-128, 0), 0.2] as [number, number, number]} />}
  </group>;
}
