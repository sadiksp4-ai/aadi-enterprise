import { Suspense, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { EQUIPMENT, LAYERS } from './stations';

type ControlsHandle = ComponentRef<typeof OrbitControls>;

export interface ShowroomCameraApi {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}

export interface ShowroomCanvasProps {
  activeLayers: boolean[];
  selectedItem: string | null;
  reducedMotion: boolean;
  autoRotate: boolean;
  onPick: (id: string) => void;
  apiRef: RefObject<ShowroomCameraApi | null>;
}

type Vec3 = [number, number, number];

interface Palette {
  paper: string;
  ink: string;
  teal: string;
  accent: string;
  highlight: string;
}

interface Tone {
  line: string;
  lineOpacity: number;
  point: string;
  pointOpacity: number;
  picked: string;
}

interface PickContext {
  selected: string | null;
  onPick: (id: string) => void;
  onHover: (on: boolean) => void;
}

let paletteCache: Palette | null = null;

/** Reads the brand tokens from :root so the WebGL colours never drift from CSS. */
function getPalette(): Palette {
  if (paletteCache) return paletteCache;
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  paletteCache = {
    paper: read('--palette-paper'),
    ink: read('--palette-ink'),
    teal: read('--palette-teal'),
    accent: read('--palette-accent'),
    highlight: read('--palette-highlight'),
  };
  return paletteCache;
}

function brightTone(p: Palette): Tone {
  return { line: p.accent, lineOpacity: 0.95, point: p.ink, pointOpacity: 0.9, picked: p.highlight };
}

function ghostTone(p: Palette): Tone {
  return { line: p.teal, lineOpacity: 0.22, point: p.teal, pointOpacity: 0.35, picked: p.highlight };
}

/** Small seeded PRNG so the point cloud is identical on every render. */
function mulberry32(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scatters points uniformly across the triangles of a geometry's surface. */
function surfaceCloud(geometry: THREE.BufferGeometry, count: number): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const triangles = (index ? index.count : position.count) / 3;
  const rand = mulberry32(Math.round(triangles) * 31 + count);
  const out = new Float32Array(count * 3);
  const vertex = (i: number) => (index ? index.getX(i) : i);

  for (let i = 0; i < count; i++) {
    const t = Math.floor(rand() * triangles) * 3;
    const a = vertex(t);
    const b = vertex(t + 1);
    const c = vertex(t + 2);
    let u = rand();
    let v = rand();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    for (let k = 0; k < 3; k++) {
      const pa = k === 0 ? position.getX(a) : k === 1 ? position.getY(a) : position.getZ(a);
      const pb = k === 0 ? position.getX(b) : k === 1 ? position.getY(b) : position.getZ(b);
      const pc = k === 0 ? position.getX(c) : k === 1 ? position.getY(c) : position.getZ(c);
      out[i * 3 + k] = pa + u * (pb - pa) + v * (pc - pa);
    }
  }

  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute('position', new THREE.BufferAttribute(out, 3));
  return cloud;
}

interface Shape {
  edges: THREE.BufferGeometry;
  cloud: THREE.BufferGeometry;
  hit: THREE.BufferGeometry;
}

const shapes = new Map<string, Shape>();

function shape(key: string, area: number, make: () => THREE.BufferGeometry): Shape {
  const cached = shapes.get(key);
  if (cached) return cached;
  const geometry = make();
  const built: Shape = {
    edges: new THREE.EdgesGeometry(geometry, 20),
    cloud: surfaceCloud(geometry, Math.min(260, Math.round(28 + area * 13))),
    hit: geometry,
  };
  shapes.set(key, built);
  return built;
}

function box(w: number, h: number, d: number): Shape {
  const area = 2 * (w * h + w * d + h * d);
  return shape(`b${w},${h},${d}`, area, () => new THREE.BoxGeometry(w, h, d));
}

function cyl(r: number, h: number, segments = 28): Shape {
  const area = 2 * Math.PI * r * (r + h);
  return shape(`c${r},${h},${segments}`, area, () => new THREE.CylinderGeometry(r, r, h, segments));
}

interface PartProps {
  s: Shape;
  at?: Vec3;
  rot?: Vec3;
  tone: Tone;
  id?: string;
  ctx?: PickContext;
}

function Part({ s, at = [0, 0, 0], rot = [0, 0, 0], tone, id, ctx }: PartProps) {
  const picked = Boolean(id) && ctx?.selected === id;

  return (
    <group position={at} rotation={rot}>
      <lineSegments geometry={s.edges}>
        <lineBasicMaterial
          color={picked ? tone.picked : tone.line}
          transparent
          opacity={picked ? 1 : tone.lineOpacity}
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
      <points geometry={s.cloud}>
        <pointsMaterial
          color={tone.point}
          size={0.034}
          sizeAttenuation
          transparent
          opacity={tone.pointOpacity}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
      {id && ctx && (
        <mesh
          geometry={s.hit}
          onClick={(event) => {
            event.stopPropagation();
            ctx.onPick(id);
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            ctx.onHover(true);
          }}
          onPointerOut={() => ctx.onHover(false)}
        >
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

interface LayerProps {
  tone: Tone;
  ctx?: PickContext;
}

/** Layer 01: extraction hood, multi-burner range, fryer, convection oven and prep table. */
function HotKitchenLayer({ tone, ctx }: LayerProps) {
  return (
    <>
      <Part s={box(5.2, 0.03, 3.2)} at={[0, 0.015, 0]} tone={tone} />

      <Part s={box(4.4, 0.32, 1.6)} at={[0, 3.1, 0]} tone={tone} id="hood" ctx={ctx} />
      <Part s={box(0.7, 1.1, 0.7)} at={[0, 3.7, -0.4]} tone={tone} id="hood" ctx={ctx} />
      {[-1.9, -1.14, -0.38, 0.38, 1.14, 1.9].map((x) => (
        <Part key={x} s={box(0.04, 0.3, 1.45)} at={[x, 2.84, 0]} tone={tone} id="hood" ctx={ctx} />
      ))}

      <Part s={box(2.2, 0.9, 1.2)} at={[-1.5, 0.45, 0]} tone={tone} id="range" ctx={ctx} />
      {[-2.0, -1.5, -1.0].map((x) =>
        [-0.3, 0.3].map((z) => (
          <Part key={`${x}-${z}`} s={cyl(0.2, 0.04, 24)} at={[x, 0.92, z]} tone={tone} id="range" ctx={ctx} />
        )),
      )}

      <Part s={box(0.7, 0.7, 1.0)} at={[0.1, 0.35, 0]} tone={tone} id="fryer" ctx={ctx} />
      <Part s={box(0.56, 0.04, 0.8)} at={[0.1, 0.72, 0]} tone={tone} id="fryer" ctx={ctx} />

      <Part s={box(1.3, 0.8, 1.2)} at={[1.5, 0.42, 0]} tone={tone} id="oven" ctx={ctx} />
      <Part s={box(1.3, 0.8, 1.2)} at={[1.5, 1.2, 0]} tone={tone} id="oven" ctx={ctx} />
      <Part s={box(1.0, 0.5, 0.04)} at={[1.5, 0.42, 0.62]} tone={tone} id="oven" ctx={ctx} />
      <Part s={box(1.0, 0.5, 0.04)} at={[1.5, 1.2, 0.62]} tone={tone} id="oven" ctx={ctx} />

      <Part s={box(4.6, 0.08, 0.7)} at={[0, 0.95, 1.2]} tone={tone} id="prep" ctx={ctx} />
      {[-2.2, 2.2].map((x) =>
        [0.92, 1.48].map((z) => (
          <Part key={`${x}-${z}`} s={box(0.06, 0.9, 0.06)} at={[x, 0.47, z]} tone={tone} id="prep" ctx={ctx} />
        )),
      )}
    </>
  );
}

function Glass({ x, z, tone, ctx }: { x: number; z: number; tone: Tone; ctx?: PickContext }) {
  return (
    <>
      <Part s={cyl(0.07, 0.01, 20)} at={[x, 0.875, z]} tone={tone} id="glassware" ctx={ctx} />
      <Part s={cyl(0.012, 0.18, 8)} at={[x, 0.965, z]} tone={tone} id="glassware" ctx={ctx} />
      <Part s={cyl(0.06, 0.1, 20)} at={[x, 1.1, z]} tone={tone} id="glassware" ctx={ctx} />
    </>
  );
}

/** Layer 02: buffet pass with round chafing dishes, stacked porcelain and stemware. */
function TablewareLayer({ tone, ctx }: LayerProps) {
  const plateStacks: Array<[number, number, number]> = [
    [0.9, -0.2, 5],
    [1.7, -0.2, 3],
  ];

  return (
    <>
      <Part s={box(5.2, 0.03, 3.2)} at={[0, 0.015, 0]} tone={tone} />
      <Part s={box(4.6, 0.8, 1.2)} at={[0, 0.4, 0]} tone={tone} />
      <Part s={box(4.8, 0.06, 1.4)} at={[0, 0.83, 0]} tone={tone} />

      {[-1.3, 0.0].map((x) => (
        <group key={x}>
          <Part s={cyl(0.42, 0.14, 36)} at={[x, 0.9, 0]} tone={tone} id="chafing" ctx={ctx} />
          <Part s={cyl(0.3, 0.12, 36)} at={[x, 1.03, 0]} tone={tone} id="chafing" ctx={ctx} />
          <Part s={cyl(0.22, 0.1, 36)} at={[x, 1.16, 0]} tone={tone} id="chafing" ctx={ctx} />
        </group>
      ))}

      {plateStacks.map(([x, z, count]) =>
        Array.from({ length: count }, (_, i) => (
          <Part
            key={`${x}-${i}`}
            s={cyl(0.36, 0.035, 40)}
            at={[x, 0.9 + i * 0.04 + 0.018, z]}
            tone={tone}
            id="plates"
            ctx={ctx}
          />
        )),
      )}

      <Glass x={-2.15} z={0.35} tone={tone} ctx={ctx} />
      <Glass x={-2.0} z={0.35} tone={tone} ctx={ctx} />
      <Glass x={2.05} z={0.35} tone={tone} ctx={ctx} />
      <Glass x={2.25} z={0.35} tone={tone} ctx={ctx} />
    </>
  );
}

/** Layer 03: pass-through dishwasher with inlet and outlet tabling and a sink bay. */
function WarewashingLayer({ tone, ctx }: LayerProps) {
  return (
    <>
      <Part s={box(5.4, 0.03, 4.0)} at={[0, 0.015, 0.2]} tone={tone} />
      <Part s={box(1.6, 2.0, 1.2)} at={[0, 1.0, 0]} tone={tone} id="dishwasher" ctx={ctx} />
      <Part s={box(1.45, 1.5, 0.04)} at={[0, 1.0, 0.62]} tone={tone} id="dishwasher" ctx={ctx} />
      <Part s={box(1.8, 0.22, 1.4)} at={[0, 2.1, 0]} tone={tone} id="dishwasher" ctx={ctx} />

      {[-2.3, 2.3].map((x) => (
        <group key={x}>
          <Part s={box(1.5, 0.9, 1.1)} at={[x, 0.45, 0]} tone={tone} id="tabling" ctx={ctx} />
          <Part s={box(1.7, 0.06, 1.2)} at={[x, 0.93, 0]} tone={tone} id="tabling" ctx={ctx} />
        </group>
      ))}

      <Part s={box(3.8, 0.85, 0.8)} at={[0, 0.425, 1.6]} tone={tone} id="sink" ctx={ctx} />
      <Part s={box(3.9, 0.06, 0.9)} at={[0, 0.88, 1.6]} tone={tone} id="sink" ctx={ctx} />
      {[-1.1, 0, 1.1].map((x) => (
        <Part key={x} s={cyl(0.3, 0.22, 28)} at={[x, 0.8, 1.6]} tone={tone} id="sink" ctx={ctx} />
      ))}
    </>
  );
}

/** Layer 04: ergonomic walk-behind scrubber silhouette with a squeegee assembly. */
function FloorCareLayer({ tone, ctx }: LayerProps) {
  return (
    <>
      <Part s={box(3.0, 0.03, 2.6)} at={[0, 0.015, 0]} tone={tone} />
      <Part s={cyl(0.5, 0.1, 32)} at={[0, 0.1, -0.05]} tone={tone} id="scrubber" ctx={ctx} />
      <Part s={box(1.3, 0.45, 1.0)} at={[0, 0.4, 0]} tone={tone} id="scrubber" ctx={ctx} />
      <Part s={box(1.2, 0.3, 0.8)} at={[0, 0.75, 0.1]} tone={tone} id="scrubber" ctx={ctx} />
      <Part s={box(0.06, 1.5, 0.06)} at={[-0.5, 1.05, -0.9]} rot={[-0.35, 0, 0]} tone={tone} id="scrubber" ctx={ctx} />
      <Part s={box(0.06, 1.5, 0.06)} at={[0.5, 1.05, -0.9]} rot={[-0.35, 0, 0]} tone={tone} id="scrubber" ctx={ctx} />
      <Part s={box(1.1, 0.06, 0.06)} at={[0, 1.8, -1.15]} tone={tone} id="scrubber" ctx={ctx} />
      <Part s={box(1.3, 0.06, 0.1)} at={[0, 0.1, 0.9]} tone={tone} id="scrubber" ctx={ctx} />
    </>
  );
}

/** Layer 05: reach-in chiller and chest freezer for the cold-chain layer. */
function ColdChainLayer({ tone, ctx }: LayerProps) {
  return (
    <>
      <Part s={box(3.8, 0.03, 2.8)} at={[0, 0.015, 0]} tone={tone} />
      <Part s={box(1.15, 2.1, 1.0)} at={[-1.0, 1.05, 0]} tone={tone} id="chiller" ctx={ctx} />
      <Part s={box(1.0, 1.9, 0.04)} at={[-1.0, 1.1, 0.52]} tone={tone} id="chiller" ctx={ctx} />
      <Part s={box(0.05, 1.6, 0.05)} at={[-0.55, 1.1, 0.56]} tone={tone} id="chiller" ctx={ctx} />
      <Part s={box(0.85, 0.35, 0.8)} at={[-1.0, 2.28, -0.05]} tone={tone} id="chiller" ctx={ctx} />
      <Part s={box(1.55, 0.95, 1.05)} at={[0.9, 0.48, 0.2]} tone={tone} id="freezer" ctx={ctx} />
      <Part s={box(1.48, 0.06, 0.98)} at={[0.9, 0.99, 0.2]} tone={tone} id="freezer" ctx={ctx} />
      <Part s={box(0.95, 0.05, 0.06)} at={[0.9, 0.99, -0.15]} tone={tone} id="freezer" ctx={ctx} />
    </>
  );
}

/** Layer 02: stainless prep table, integral sink and planetary mixer. */
function PrepLayer({ tone, ctx }: LayerProps) {
  return (
    <>
      <Part s={box(5.2, 0.03, 3.2)} at={[0, 0.015, 0]} tone={tone} />
      <Part s={box(1.5, 0.9, 0.7)} at={[-1.2, 0.45, 0]} tone={tone} id="prep-table" ctx={ctx} />
      <Part s={box(0.8, 0.9, 0.7)} at={[0.7, 0.45, 0]} tone={tone} id="prep-sink" ctx={ctx} />
      <Part s={box(0.5, 0.6, 0.5)} at={[-1.2, 1.2, 0]} tone={tone} id="mixer" ctx={ctx} />
    </>
  );
}

const LAYER_MODELS = [
  HotKitchenLayer,
  PrepLayer,
  WarewashingLayer,
  ColdChainLayer,
  TablewareLayer,
  FloorCareLayer,
];

/** A radial LiDAR-style point cloud that fades from teal at the centre to the page colour at the rim. */
function LidarFloor({ p }: { p: Palette }) {
  const geometry = useMemo(() => {
    const count = 9000;
    const radius = 9.2;
    const rand = mulberry32(7);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const centre = new THREE.Color(p.teal);
    const rim = new THREE.Color(p.paper);
    const tint = new THREE.Color();

    for (let i = 0; i < count; i++) {
      let r = 0;
      let fall = 0;
      do {
        r = radius * Math.sqrt(rand());
        fall = 1 - r / radius;
      } while (rand() > Math.pow(fall, 0.6));

      const theta = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = 0.01 + rand() * 0.02;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      tint.copy(rim).lerp(centre, Math.pow(fall, 1.4));
      colors[i * 3] = tint.r;
      colors[i * 3 + 1] = tint.g;
      colors[i * 3 + 2] = tint.b;
    }

    const cloud = new THREE.BufferGeometry();
    cloud.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    cloud.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return cloud;
  }, [p]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        vertexColors
        size={0.045}
        sizeAttenuation
        transparent
        opacity={0.9}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

function ShowroomScene({
  activeLayers,
  selectedItem,
  reducedMotion,
  autoRotate,
  onPick,
  apiRef,
}: ShowroomCanvasProps) {
  const palette = useMemo(getPalette, []);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const controlsRef = useRef<ControlsHandle | null>(null);
  const [hovered, setHovered] = useState(false);

  const selectedLayer = selectedItem
    ? (EQUIPMENT.find((item) => item.id === selectedItem)?.layer ?? null)
    : null;

  useCursor(hovered);

  useEffect(() => {
    apiRef.current = {
      zoomIn: () => controlsRef.current?.dollyIn(1.2),
      zoomOut: () => controlsRef.current?.dollyOut(1.2),
      reset: () => controlsRef.current?.reset(),
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef]);

  useFrame((state) => {
    if (reducedMotion) return;
    const time = state.clock.getElapsedTime();
    ringRefs.current.forEach((node, index) => {
      if (!node) return;
      const pulse = index === selectedLayer ? 1 + Math.sin(time * 1.6) * 0.04 : 1;
      node.scale.setScalar(pulse);
    });
  });

  const ctx: PickContext = { selected: selectedItem, onPick, onHover: setHovered };

  return (
    <>
      <LidarFloor p={palette} />

      {LAYERS.map((layer, index) => {
        const on = activeLayers[index];
        const focused = selectedLayer === index;
        const tone = on ? brightTone(palette) : ghostTone(palette);
        const Model = LAYER_MODELS[index];

        return (
          <group key={layer.id} position={[layer.anchor[0], 0, layer.anchor[1]]}>
            <mesh
              ref={(node: THREE.Mesh | null) => {
                ringRefs.current[index] = node;
              }}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.03, 0]}
            >
              <ringGeometry args={[2.3, 2.36, 96]} />
              <meshBasicMaterial
                color={on || focused ? palette.accent : palette.teal}
                transparent
                opacity={focused ? 0.95 : on ? 0.45 : 0.15}
                depthWrite={false}
                toneMapped={false}
                side={THREE.DoubleSide}
              />
            </mesh>

            <Model tone={tone} ctx={on ? ctx : undefined} />
          </group>
        );
      })}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        autoRotate={autoRotate && !reducedMotion}
        autoRotateSpeed={0.7}
        minPolarAngle={0.45}
        maxPolarAngle={1.35}
        minDistance={10}
        maxDistance={22}
        target={[0, 1.4, 0]}
      />
    </>
  );
}

export default function ShowroomCanvas(props: ShowroomCanvasProps) {
  return (
    <Canvas
      dpr={[1, 1.7]}
      camera={{ position: [0, 10.6, 16.2], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearAlpha(0);
      }}
      style={{ width: '100%', height: '100%' }}
    >
      <Suspense fallback={null}>
        <ShowroomScene {...props} />
      </Suspense>
    </Canvas>
  );
}
