import { Suspense, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import ExplodedAssembly, { type AssemblyMetrics } from './ExplodedAssembly';
import type { ExplorerModel } from './explorer-config';

type ControlsHandle = ComponentRef<typeof OrbitControls>;

export interface ExplorerCameraApi {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}

export interface EquipmentViewerProps {
  config: ExplorerModel;
  exploded: boolean;
  selectedId: string | null;
  autoRotate: boolean;
  reducedMotion: boolean;
  onSelect: (id: string | null) => void;
  onReady: () => void;
  onUnavailable: () => void;
  apiRef: RefObject<ExplorerCameraApi | null>;
}

RectAreaLightUniformsLib.init();

const VIEW_DIRECTION = new THREE.Vector3(0.82, 0.58, 0.92).normalize();

function fitDistance(radius: number, camera: THREE.PerspectiveCamera, padding: number): number {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const vertical = radius / Math.sin(vFov / 2);
  const horizontal = radius / Math.sin(hFov / 2);
  return Math.max(vertical, horizontal) * padding;
}

/** Neutral studio reflections, matching the kitchen so the steel reads the same. */
function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const texture = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      texture.dispose();
      generator.dispose();
    };
  }, [gl, scene]);

  return null;
}

function Lighting({ compact, radius }: { compact: boolean; radius: number }) {
  const shadowMap = compact ? 1024 : 2048;
  const reach = Math.max(3.5, radius * 3.4);

  return (
    <>
      <ambientLight intensity={0.18} />
      <hemisphereLight args={['#e6efec', '#0d0f10', 0.42]} />

      <rectAreaLight
        args={['#fff8ef', 1.2, reach * 1.8, reach * 1.2]}
        position={[0, reach * 1.5, radius * 0.4]}
        rotation={[-Math.PI / 2, 0, 0]}
      />

      <directionalLight
        position={[-reach * 0.6, reach * 1.5, reach * 0.8]}
        intensity={1.15}
        color="#fff9f0"
        castShadow
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={0.2}
        shadow-camera-far={reach * 4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
        shadow-radius={4}
      />

      <pointLight position={[-reach, reach * 0.7, reach * 0.6]} color="#e2ebe8" intensity={reach * 0.7} distance={reach * 5} decay={2} />
      <pointLight position={[reach, reach * 0.8, 0]} color="#e8ebea" intensity={reach * 0.6} distance={reach * 5} decay={2} />
      <directionalLight position={[0, reach, -reach]} color="#cfe6e2" intensity={0.6} />
    </>
  );
}

function CameraRig({
  metrics,
  exploded,
  controlsRef,
  apiRef,
  compact,
}: {
  metrics: AssemblyMetrics | null;
  exploded: boolean;
  controlsRef: RefObject<ControlsHandle | null>;
  apiRef: RefObject<ExplorerCameraApi | null>;
  compact: boolean;
}) {
  const { camera: activeCamera, size } = useThree();
  const camera = activeCamera as THREE.PerspectiveCamera;
  const pending = useRef<{ target: THREE.Vector3; position: THREE.Vector3 } | null>(null);
  const snapped = useRef(false);

  const place = (instant: boolean) => {
    const controls = controlsRef.current;
    if (!metrics || !controls) return;
    const target = new THREE.Vector3(...(exploded ? metrics.explodedCentre : metrics.centre));
    const radius = exploded ? metrics.explodedRadius : metrics.radius;
    // Exploded parts sit on a wider sphere, so they keep tight framing on wide
    // screens; portrait stages need more room or the near parts crop.
    const padding = exploded ? (camera.aspect < 0.8 ? 1.18 : 1.08) : 1.2;
    const distance = fitDistance(radius, camera, padding);
    const position = target.clone().addScaledVector(VIEW_DIRECTION, distance);

    if (instant || !snapped.current) {
      camera.position.copy(position);
      controls.target.copy(target);
      controls.update();
      snapped.current = true;
      pending.current = null;
    } else {
      pending.current = { target, position };
    }
  };

  useEffect(() => {
    place(true);
    // Re-frame whenever the viewport changes shape or the model changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics, size.width, size.height, compact]);

  useEffect(() => {
    if (!snapped.current) return;
    place(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exploded]);

  useEffect(() => {
    apiRef.current = {
      zoomIn: () => controlsRef.current?.dollyIn(1.2),
      zoomOut: () => controlsRef.current?.dollyOut(1.2),
      reset: () => {
        snapped.current = false;
        place(true);
      },
    };
    return () => {
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiRef, metrics, exploded]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    const goal = pending.current;
    if (!goal || !controls) return;

    const blend = 1 - Math.exp(-4.5 * delta);
    camera.position.lerp(goal.position, blend);
    controls.target.lerp(goal.target, blend);

    if (
      camera.position.distanceToSquared(goal.position) < 1e-4 &&
      controls.target.distanceToSquared(goal.target) < 1e-6
    ) {
      camera.position.copy(goal.position);
      controls.target.copy(goal.target);
      pending.current = null;
    }
  });

  return null;
}

/**
 * Studio floor: an unlit radial pool that fades into the background, plus an
 * invisible shadow catcher. Lighting the floor directly showed the softbox
 * footprint as a hard wedge, and any finite lit plane showed its own edge.
 */
function StudioFloor({ radius }: { radius: number }) {
  const pool = useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(44, 50, 52, 1)');
    gradient.addColorStop(0.38, 'rgba(31, 36, 38, 0.72)');
    gradient.addColorStop(0.7, 'rgba(17, 20, 21, 0.26)');
    gradient.addColorStop(1, 'rgba(10, 12, 13, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  useEffect(() => () => pool?.dispose(), [pool]);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} renderOrder={-1}>
        <planeGeometry args={[radius * 26, radius * 26]} />
        <meshBasicMaterial
          map={pool ?? undefined}
          color={pool ? '#ffffff' : '#161a1b'}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow renderOrder={0}>
        <planeGeometry args={[radius * 16, radius * 16]} />
        <shadowMaterial transparent opacity={0.4} color="#000000" />
      </mesh>
    </>
  );
}

function ExplorerScene(props: EquipmentViewerProps & { onMetrics: (metrics: AssemblyMetrics) => void; metrics: AssemblyMetrics | null }) {
  const controlsRef = useRef<ControlsHandle | null>(null);
  const { size } = useThree();
  const compact = size.width < 720;
  const [hovered, setHovered] = useState<string | null>(null);
  const radius = props.metrics?.radius ?? 1;

  useCursor(Boolean(hovered));

  return (
    <>
      <color attach="background" args={['#0a0c0d']} />
      <fog
        attach="fog"
        args={['#0a0c0d', Math.max(10, radius * 8), Math.max(30, radius * 30)]}
      />
      <StudioEnvironment />
      <Lighting compact={compact} radius={radius} />

      <StudioFloor radius={radius} />

      <Suspense fallback={null}>
        <ExplodedAssembly
          config={props.config}
          exploded={props.exploded}
          selectedId={props.selectedId}
          reducedMotion={props.reducedMotion}
          onSelect={props.onSelect}
          onHover={setHovered}
          onMetrics={props.onMetrics}
          onUnavailable={props.onUnavailable}
        />
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enableZoom
        zoomSpeed={0.8}
        enablePan={false}
        rotateSpeed={0.55}
        autoRotate={props.autoRotate && !props.reducedMotion}
        autoRotateSpeed={0.45}
        minPolarAngle={0.45}
        maxPolarAngle={1.42}
        minDistance={radius * 1.1}
        maxDistance={radius * 9}
        target={props.metrics ? props.metrics.centre : [0, 0.8, 0]}
      />

      <CameraRig
        metrics={props.metrics}
        exploded={props.exploded}
        controlsRef={controlsRef}
        apiRef={props.apiRef}
        compact={compact}
      />
    </>
  );
}

export default function EquipmentViewer(props: EquipmentViewerProps) {
  const [metrics, setMetrics] = useState<AssemblyMetrics | null>(null);
  const compact = typeof window !== 'undefined' && window.matchMedia('(max-width: 719px)').matches;

  const handleMetrics = (next: AssemblyMetrics) => {
    setMetrics(next);
    props.onReady();
  };

  return (
    <Canvas
      shadows
      dpr={[1, compact ? 1.35 : 1.75]}
      camera={{ position: [2.6, 2, 3], fov: 32, near: 0.05, far: 120 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.92;
      }}
      onPointerMissed={() => props.onSelect(null)}
      style={{ width: '100%', height: '100%' }}
    >
      <ExplorerScene {...props} metrics={metrics} onMetrics={handleMetrics} />
    </Canvas>
  );
}
