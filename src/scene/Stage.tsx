import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundTick } from '../sound';
import { advance, useGame, type Game } from '../store';
import { Beans, Grinder } from './Beans';
import { Drinks } from './Cup';
import { Machine } from './Machine';
import { Box, COLORS, M, Part, still } from './parts';
import { Puck } from './Puck';
import { WorldMap, place } from './WorldMap';
import { ORIGINS } from '../origins';

const SUBJECTS = ['bar', 'beans', 'puck', 'cups', 'map'] as const;
type Subject = (typeof SUBJECTS)[number];
interface View { pos: THREE.Vector3; at: THREE.Vector3; width: number; subject: Subject }
const view = (pos: [number, number, number], at: [number, number, number], width: number, subject: Subject): View => ({ pos: new THREE.Vector3(...pos), at: new THREE.Vector3(...at), width, subject });
const machine = view([3.2, 3.9, 13], [-0.45, 2.9, 0], 7, 'bar'), cut = view([1.3, 5, 8.6], [0, 2.55, 0], 4.2, 'puck');
const PLAY = view([3.6, 4.3, 14], [0.25, 2.75, 0], 7.6, 'bar');
const LESSONS = [view([0, 3, 11], [0, 1.85, 0], 6.6, 'beans'), machine, cut, view([1.3, 5.6, 10], [0, 3.05, 0], 4.2, 'puck'), machine, cut, view([0, 3.4, 11], [-0.1, 0.95, 0], 9, 'cups'), view([0, 3.3, 11.5], [0, 2.85, 0], 11.6, 'map')];
const CLOSE = ORIGINS.map(o => { const [x, y] = place(o.lon, o.lat); return view([x + 0.5, y + 0.3, 6.2], [x, y, -0.4], 3.4, 'map'); });
const current = (g: Game) => g.mode === 'play' ? PLAY : g.ch === 7 && g.origin >= 0 ? CLOSE[g.origin] : LESSONS[g.ch];
const FOV = 32;

/** Moves the camera between views and backs off on narrow screens so the subject still fits. */
function Rig() {
  const target = useGame(current), { size, camera } = useThree(), ctl = useRef<ComponentRef<typeof OrbitControls>>(null!);
  const move = useRef<{ t: number; p0: THREE.Vector3; a0: THREE.Vector3; p1: THREE.Vector3; a1: THREE.Vector3 } | null>(null), prev = useRef<View | null>(null);
  useLayoutEffect(() => {
    const d = target.pos.clone().sub(target.at), need = target.width / (2 * Math.tan(FOV * Math.PI / 360) * (size.width / size.height));
    if (d.length() < need) d.setLength(need);
    const p1 = target.at.clone().add(d), a1 = target.at.clone(), glide = !still && prev.current && prev.current !== target && prev.current.subject === target.subject;
    prev.current = target;
    if (glide) move.current = { t: 0, p0: camera.position.clone(), a0: ctl.current.target.clone(), p1, a1 };
    else { move.current = null; camera.position.copy(p1); ctl.current.target.copy(a1); ctl.current.update(); }
  }, [target, size.width, size.height, camera]);
  useFrame((_, dt) => {
    const m = move.current; if (!m) return;
    m.t = Math.min(1, m.t + dt / 0.9); const k = m.t * m.t * (3 - 2 * m.t);
    camera.position.lerpVectors(m.p0, m.p1, k); ctl.current.target.lerpVectors(m.a0, m.a1, k); if (m.t === 1) move.current = null;
  });
  return <OrbitControls ref={ctl} enablePan={false} enableZoom={false} minPolarAngle={0.7} maxPolarAngle={1.62} minAzimuthAngle={-0.9} maxAzimuthAngle={0.9} />;
}

function World() {
  const { gl, scene } = useThree(), g = useRef<Partial<Record<Subject | 'room', THREE.Group | null>>>({});
  const inner = useMemo(() => { const c = new THREE.PerspectiveCamera(30, 1, 0.1, 50); c.position.set(0.6, 3.6, 8.2); c.lookAt(0, 2.35, 0); return c; }, []);
  const colors = useMemo(() => ({ wall: new THREE.Color(COLORS.wall), inset: new THREE.Color(COLORS.inset) }), []);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl), env = pm.fromScene(new RoomEnvironment(), 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.55;
    return () => { env.dispose(); pm.dispose(); };
  }, [gl, scene]);
  useFrame((_, dt) => { advance(Math.min(dt, 0.05)); soundTick(); }, -1);
  // Priority 1 takes over rendering: the main view first, then the puck cutaway inside the #inset frame.
  useFrame(({ camera, size }) => {
    const { subject } = current(useGame.getState());
    const draw = (s: Subject, cam: THREE.Camera) => { for (const k of SUBJECTS) g.current[k]!.visible = k === s; gl.render(scene, cam); };
    gl.setScissorTest(false); gl.setViewport(0, 0, size.width, size.height); g.current.room!.visible = true; scene.background = colors.wall; draw(subject, camera);
    const frame = subject === 'bar' ? document.getElementById('inset')?.getBoundingClientRect() : null;
    if (!frame || frame.width < 4) return;
    const box = gl.domElement.getBoundingClientRect(), x = frame.left - box.left, y = box.bottom - frame.bottom;
    gl.setScissorTest(true); gl.setScissor(x, y, frame.width, frame.height); gl.setViewport(x, y, frame.width, frame.height);
    inner.aspect = frame.width / frame.height; inner.updateProjectionMatrix(); g.current.room!.visible = false; scene.background = colors.inset; draw('puck', inner);
  }, 1);
  const hold = (k: Subject | 'room') => (o: THREE.Group | null) => { g.current[k] = o; };
  return <>
    <directionalLight color="#fff2dc" intensity={2.1} position={[-6, 10, 8]} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03}>
      <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -4, 1, 30]} />
    </directionalLight>
    <group ref={hold('room')}>
      <Part flat m={M.wall} position={[0, 8, -3.2]}><planeGeometry args={[80, 40]} /></Part>
      <Box m={M.red} s={[60, 0.5, 6.4]} r={0.12} position={[0, -0.25, 0.2]} /><Part flat m={M.brown} position-y={-6.5}><boxGeometry args={[60, 12, 5.6]} /></Part>
    </group>
    <group ref={hold('bar')}><Machine /><Grinder /></group><group ref={hold('beans')}><Beans /></group><group ref={hold('puck')}><Puck /></group><group ref={hold('cups')}><Drinks /></group><group ref={hold('map')}><WorldMap /></group>
  </>;
}

export function Stage() {
  return <Canvas flat shadows="percentage" dpr={[1, 2]} camera={{ fov: FOV, near: 0.1, far: 100, position: [3.6, 4.3, 14] }}><World /><Rig /></Canvas>;
}
