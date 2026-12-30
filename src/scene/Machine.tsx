import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ORDERS } from '../sim';
import { live, useGame } from '../store';
import { Cup } from './Cup';
import { Box, COLORS, Cyl, Label, M, Part, clamp, lerp, still } from './parts';

type V3 = [number, number, number];
const PATH = new THREE.CatmullRomCurve3(([[-2.85, 0.5, -0.3], [-2.85, 2.5, -0.3], [-2.85, 4.2, -0.3], [-2.5, 4.62, -0.25], [-1.7, 4.6, -0.2], [-0.8, 4.6, -0.2], [-0.2, 4.75, -0.2], [0.6, 4.75, -0.2], [1.35, 4.8, -0.15], [1.5, 4.95, 0.4], [1, 5, 0.9], [0.25, 4.9, 0.95], [0, 4.5, 0.95], [0, 3.2, 0.95]] as V3[]).map(a => new THREE.Vector3(...a)), false, 'catmullrom', 0.4);
const BEADS = 80, cold = new THREE.Color('#2f9fd0'), hot = new THREE.Color('#e8472c'), pale = new THREE.Color('#c48a4a'), dark = new THREE.Color('#7a3d18');
const FOAM = { arabica: 0.075, blend: 0.11, robusta: 0.15 };
const FONT = '"Gabarito Variable", sans-serif';

function canvasTexture(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return { g: c.getContext('2d')!, tex };
}

/** Tank to group head: beads travel the pipe and turn from blue to red inside the boiler. */
function Water() {
  const beads = useRef<THREE.InstancedMesh>(null!), phase = useRef(0), tools = useMemo(() => ({ q: new THREE.Object3D(), c: new THREE.Color() }), []);
  useFrame((_, dt) => {
    const s = live.shot, demo = useGame.getState().mode === 'learn' && useGame.getState().ch === 1, on = s?.on || demo, { q, c } = tools;
    if (!still || s?.on) phase.current += Math.min(dt, 0.05) * (s?.on ? 0.03 + s.flow * 0.035 : demo ? 0.03 : 0);
    for (let i = 0; i < BEADS; i++) {
      const u = (i / BEADS + phase.current) % 1; PATH.getPointAt(u, q.position); q.scale.setScalar(on ? 1 : 0.75); q.updateMatrix();
      beads.current.setMatrixAt(i, q.matrix); beads.current.setColorAt(i, c.copy(cold).lerp(hot, clamp((u - 0.55) / 0.13, 0, 1)));
    }
    beads.current.instanceMatrix.needsUpdate = true; beads.current.instanceColor!.needsUpdate = true;
  });
  return <>
    <Part m={M.pipe}><tubeGeometry args={[PATH, 160, 0.085, 12]} /></Part>
    <instancedMesh ref={beads} args={[undefined, undefined, BEADS]} frustumCulled={false}><sphereGeometry args={[0.062, 12, 10]} /><meshBasicMaterial /></instancedMesh>
  </>;
}

function Gauge() {
  const needle = useRef<THREE.Group>(null!), face = useMemo(() => canvasTexture(256, 256), []);
  useEffect(() => {
    const draw = () => {
      const { g, tex } = face; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 256); g.translate(128, 128);
      g.font = `700 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let b = 0; b <= 15; b++) {
        const a = (-225 + b * 18) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a);
        g.strokeStyle = b >= 8 && b <= 10 ? COLORS.counter : COLORS.brown; g.lineWidth = b % 3 ? 4 : 8;
        g.beginPath(); g.moveTo(x * 116, y * 116); g.lineTo(x * 98, y * 98); g.stroke();
        if (b % 3 === 0) { g.fillStyle = COLORS.brown; g.fillText(String(b), x * 74, y * 74); }
      }
      tex.needsUpdate = true;
    };
    draw(); void document.fonts?.ready.then(draw);
  }, [face]);
  useFrame(() => { needle.current.rotation.z = (225 - (live.shot?.p ?? 0) * 18) * Math.PI / 180; });
  return <group position={[1.35, 3.85, 1.56]}>
    <Cyl m={M.steel} a={[0.38, 0.38, 0.12]} rotation-x={Math.PI / 2} />
    <mesh position-z={0.065}><circleGeometry args={[0.33, 48]} /><meshBasicMaterial map={face.tex} /></mesh>
    <group ref={needle} position-z={0.08}><mesh position-x={0.1}><boxGeometry args={[0.26, 0.022, 0.01]} /><meshBasicMaterial color={COLORS.counter} /></mesh></group>
  </group>;
}

function Scale() {
  const lcd = useMemo(() => canvasTexture(512, 96), []), last = useRef('');
  useFrame(() => {
    const s = live.shot, t = (s?.t ?? 0).toFixed(1) + ' s', w = (s?.w ?? 0).toFixed(1) + ' g', { g, tex } = lcd;
    if (t + w === last.current) return; last.current = t + w;
    g.fillStyle = '#1b1210'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffe2a0'; g.font = `700 72px ${FONT}`; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillText(t, 18, 52); g.textAlign = 'right'; g.fillText(w, 494, 52); tex.needsUpdate = true;
  });
  return <group position={[0, 0.57, 0.95]}>
    <Box m={M.dark} s={[1.75, 0.16, 1.85]} r={0.06} position={[0, 0.09, 0.16]} />
    <group position={[0, 0.2, 0.98]} rotation-x={-0.55}>
      <Box m={M.dark} s={[1.6, 0.4, 0.08]} r={0.03} /><mesh position-z={0.045}><planeGeometry args={[1.48, 0.28]} /><meshBasicMaterial map={lcd.tex} /></mesh>
    </group>
  </group>;
}

export function Machine() {
  const learn = useGame(g => g.mode === 'learn'), lesson = useGame(g => g.mode === 'learn' && g.ch === 1), apart = useGame(g => g.explode > 0.5);
  const order = useGame(g => g.mode === 'learn' ? 'espresso' : g.order), bean = useGame(g => g.mode === 'learn' ? 'arabica' : g.cfg.bean), big = order === 'crema';
  const water = useRef<THREE.Mesh>(null!), rotor = useRef<THREE.Mesh>(null!), knob = useRef<THREE.Mesh>(null!), lamp = useRef<THREE.MeshStandardMaterial>(null!);
  const screen = useRef<THREE.Group>(null!), basket = useRef<THREE.Group>(null!), porta = useRef<THREE.Group>(null!), serving = useRef<THREE.Group>(null!), streams = useRef<(THREE.Mesh | null)[]>([]);
  const surface = useMemo(() => ({ y: 0.05 }), []), ex = useRef(0);

  useFrame(({ clock }, dt) => {
    const s = live.shot, flow = s?.flow ?? 0, w = s?.w ?? 0, chan = s?.chan ?? 0, goal = lesson ? useGame.getState().explode : 0;
    const wl = 2.9 - w * 0.006; water.current.scale.y = wl; water.current.position.y = 0.22 + wl / 2;
    lamp.current.emissiveIntensity = s?.on ? 1.6 : 0; knob.current.rotation.z = lerp(knob.current.rotation.z, s?.on ? -1.5 : 0, 0.15);
    if (s?.on || (lesson && !still)) rotor.current.rotation.y += dt * 8;
    const e = ex.current = still ? goal : lerp(ex.current, goal, 1 - Math.exp(-dt * 7));
    screen.current.position.y = 2.95 - e * 0.3; basket.current.position.y = 2.78 - e * 0.75; porta.current.position.y = 2.76 - e * 1.6;
    serving.current.visible = e < 0.04;
    const top = 0.76 + surface.y, y0 = 2.24;
    streams.current.forEach((m, i) => {
      if (!m) return; const d = i ? 1 : -1, r = 0.014 + 0.017 * Math.sqrt(flow), wob = chan > 0.05 ? Math.sin(clock.elapsedTime * 38 + d) * 0.03 * chan : 0;
      m.visible = flow > 0.03; m.scale.set(r, y0 - top, r); m.position.set(d * 0.19 + wob, (y0 + top) / 2, 0.95);
    });
    M.stream.color.lerp(chan > 0.1 || (s?.t ?? 0) > 32 ? pale : dark, 0.05); // the shot "blonds" when it is spent
  });

  return <>
    <Box m={M.enamel} s={[4.2, 0.45, 3.3]} position-y={0.27} /><Box m={M.dark} s={[3.4, 0.08, 1.7]} r={0.03} position={[0, 0.49, 0.75]} />
    {Array.from({ length: 15 }, (_, i) => <Part key={i} flat m={M.steel} position={[(i - 7) * 0.22, 0.54, 0.75]}><boxGeometry args={[0.07, 0.05, 1.55]} /></Part>)}
    <Box m={M.enamel} s={[4.2, 3.3, 0.9]} position={[0, 2, -1.15]} /><Box m={M.steel} s={[3.7, 2.5, 0.05]} r={0.02} position={[0, 2, -0.7]} />
    <Box m={M.enamel} s={[4.2, 0.85, 3.1]} position-y={3.8} /><Box m={M.glass} s={[4.05, 1.15, 2.9]} r={0.12} position-y={4.8} />
    <Box m={M.enamel} s={[4.2, 0.16, 3.1]} r={0.07} position-y={5.43} /><Box m={M.red} s={[4.21, 0.12, 3.11]} r={0.05} position-y={3.5} />
    {([[-1.3, 0.2], [-0.45, 0.3], [0.4, 0.1], [1.25, 0.25]] as const).map(([x, z], i) => <Cyl key={i} m={i % 2 ? M.red : M.enamel} a={[0.36, 0.24, 0.42]} position={[x, 5.72, z]} />)}

    <group position={[-2.85, 0, -0.3]}>
      <Cyl m={M.glass} a={[0.6, 0.6, 3.5]} position-y={1.95} /><Cyl ref={water} m={M.water} a={[0.54, 0.54, 1]} />
      <Cyl m={M.enamel} a={[0.66, 0.66, 0.2]} position-y={0.1} /><Cyl m={M.enamel} a={[0.66, 0.66, 0.16]} position-y={3.76} />
    </group>
    <Part m={M.copper} position={[0.5, 4.75, -0.2]} rotation-z={Math.PI / 2}><capsuleGeometry args={[0.42, 1, 12, 32]} /></Part>
    {[0.15, 0.85].map(x => <Part key={x} m={M.steel} position={[x, 4.75, -0.2]} rotation-y={Math.PI / 2}><torusGeometry args={[0.43, 0.035, 10, 40]} /></Part>)}
    <Box m={M.dark} s={[0.75, 0.5, 0.6]} position={[-1.25, 4.6, -0.2]} /><Cyl ref={rotor} m={M.red} a={[0.2, 0.2, 0.2, 6]} position={[-1.25, 4.6, 0.18]} rotation-x={Math.PI / 2} />
    <Water /><Gauge />
    <mesh position={[-1.65, 3.85, 1.55]}><sphereGeometry args={[0.09, 20, 16]} /><meshStandardMaterial ref={lamp} color="#6a2a20" emissive="#ff3a20" emissiveIntensity={0} /></mesh>
    <Cyl ref={knob} m={M.dark} a={[0.24, 0.26, 0.2]} position={[-1.15, 3.85, 1.62]} rotation-x={Math.PI / 2}><Part m={M.enamel} position={[0, 0.11, -0.1]}><boxGeometry args={[0.05, 0.02, 0.2]} /></Part></Cyl>

    <Cyl m={M.steel} a={[0.62, 0.72, 0.5]} position={[0, 3.2, 0.95]} />
    <group ref={screen} position={[0, 2.95, 0.95]}><Cyl m={M.steel} a={[0.5, 0.5, 0.05]} />{lesson && apart && <Label k="screen" at={[0.85, 0, 0]} />}</group>
    <group ref={basket} position={[0, 2.78, 0.95]}>
      <Cyl m={M.steel2} a={[0.52, 0.46, 0.38, 48, 1, true]} /><Cyl m={M.brown} a={[0.47, 0.47, 0.26]} position-y={-0.02} />
      <Part m={M.steel} position-y={0.19} rotation-x={Math.PI / 2}><torusGeometry args={[0.53, 0.025, 10, 48]} /></Part>{lesson && apart && <Label k="basket" at={[0.9, 0, 0]} />}
    </group>
    <group ref={porta} position={[0, 2.76, 0.95]}>
      <Cyl m={M.steel2} a={[0.62, 0.56, 0.36, 48, 1, true]} /><Cyl m={M.steel} a={[0.56, 0.3, 0.12]} position-y={-0.23} />
      <Cyl m={M.steel} a={[0.09, 0.11, 0.5]} position-z={0.8} rotation-x={Math.PI / 2} />
      <Part m={M.wood} position={[0, -0.03, 1.6]} rotation-x={Math.PI / 2 + 0.06}><capsuleGeometry args={[0.15, 0.95, 8, 24]} /></Part>
      {[-1, 1].map(d => <Cyl key={d} m={M.steel} a={[0.06, 0.07, 0.34, 20]} position={[d * 0.12, -0.38, 0]} rotation-z={d * 0.45} />)}
      {lesson && <Label k="porta" at={apart ? [0.95, 0, 0.3] : [0, -0.15, 1.65]} />}
    </group>
    <group ref={serving}>
      <Scale />
      <Cup key={order} r={big ? 0.66 : 0.46} h={big ? 0.98 : 0.78} position={[0, 0.76, 0.85]} surface={surface}
        level={() => { const w = live.shot?.w ?? 0; return { fill: w / ORDERS[order].cap, foam: FOAM[bean] * clamp(w / 25, 0, 1) }; }} />
      {[0, 1].map(i => <Cyl key={i} ref={m => { streams.current[i] = m; }} m={M.stream} a={[1, 1, 1, 14]} visible={false} />)}
    </group>
    {learn && lesson && <><Label k="group" at={[1.1, 3.2, 1.2]} />{!apart && <><Label k="tank" at={[-2.85, 3, 0.3]} /><Label k="pump" at={[-1.25, 4.6, 0.2]} /><Label k="boiler" at={[0.55, 4.75, 0.2]} /><Label k="gauge" at={[1.35, 3.85, 1.6]} /></>}</>}
  </>;
}
