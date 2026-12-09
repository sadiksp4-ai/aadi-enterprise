import { Suspense, use, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useCursor, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { LAYERS } from './stations';
import { findShowroomModel, modelsForLayer, type ShowroomModel } from './showroom-models';
import { cloneShowroomInstance, loadShowroomModel } from './model-cache';
import type { ShowroomCameraApi } from './ShowroomCanvas';

type ControlsHandle = ComponentRef<typeof OrbitControls>;

export interface KitchenModelCanvasProps {
  activeLayers: boolean[];
  selectedItem: string | null;
  focusItem: string | null;
  reducedMotion: boolean;
  autoRotate: boolean;
  panMode: boolean;
  onPick: (id: string) => void;
  onDismiss: () => void;
  apiRef: RefObject<ShowroomCameraApi | null>;
}

const TARGET = new THREE.Vector3(0, 0.9, 0.3);
const VIEW_DIRECTION = new THREE.Vector3(10.8, 8.6 - 1.1, 12.8).normalize();

/**
 * Home camera pose for a given viewport aspect. Narrower frames pull back so
 * the whole installation stays inside the frame, not just the centre.
 */
function homePose(aspect: number): { position: THREE.Vector3; target: THREE.Vector3 } {
  const distance = aspect >= 1.6 ? 20.5 : aspect >= 1.4 ? 21 : 19.5;
  const position = TARGET.clone().addScaledVector(VIEW_DIRECTION, distance);
  return { position, target: TARGET.clone() };
}

RectAreaLightUniformsLib.init();

interface ModelInstanceProps {
  model: ShowroomModel;
  selected: boolean;
  focused: boolean;
  dimmed: boolean;
  interactive: boolean;
  onPick: (id: string) => void;
  onHover: (id: string | null) => void;
}

function ModelInstance(props: ModelInstanceProps) {
  const scene = use(loadShowroomModel(props.model.file));
  if (!scene) return null;
  return <LoadedModel {...props} scene={scene} />;
}

function LoadedModel({
  model,
  selected,
  focused,
  dimmed,
  interactive,
  onPick,
  onHover,
  scene,
}: ModelInstanceProps & { scene: THREE.Group }) {
  const { object, materials, baseColors } = useMemo(() => cloneShowroomInstance(scene), [scene]);
  const [hovered, setHovered] = useState(false);
  const clickable = interactive && model.selectable !== false;

  useEffect(() => {
    const glow = selected ? 0.07 : focused || (hovered && clickable) ? 0.04 : 0;
    const tint = dimmed ? 0.5 : 1;
    materials.forEach((material) => {
      const base = baseColors.get(material);
      if (base) material.color.copy(base).multiplyScalar(tint);
      material.emissive.set(glow ? '#0ABAB5' : '#000000');
      material.emissiveIntensity = glow;
    });
  }, [materials, baseColors, selected, focused, hovered, clickable, dimmed]);

  useEffect(
    () => () => {
      materials.forEach((material) => material.dispose());
    },
    [materials],
  );

  return (
    <group
      position={model.position}
      rotation={[0, model.rotation ?? 0, 0]}
      onClick={
        clickable
          ? (event) => {
              event.stopPropagation();
              onPick(model.id);
            }
          : undefined
      }
      onPointerOver={
        clickable
          ? (event) => {
              event.stopPropagation();
              setHovered(true);
              onHover(model.id);
            }
          : undefined
      }
      onPointerOut={
        clickable
          ? () => {
              setHovered(false);
              onHover(null);
            }
          : undefined
      }
    >
      <primitive object={object} />
    </group>
  );
}

/** Two thin teal rings: a crisp inner outline and a soft outer halo. */
function SelectionRing({ model, reducedMotion, strength }: { model: ShowroomModel; reducedMotion: boolean; strength: number }) {
  const ref = useRef<THREE.Group>(null);
  const radius = Math.max(model.footprint[0], model.footprint[1]) / 2 + 0.2;

  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    ref.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 1.8) * 0.025);
  });

  if (model.ring === false) return null;

  return (
    <group ref={ref} position={[model.position[0], 0.02, model.position[2]]} renderOrder={2}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius, radius + 0.04, 72]} />
        <meshBasicMaterial color="#0ABAB5" transparent opacity={strength} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius + 0.1, radius + 0.22, 72]} />
        <meshBasicMaterial color="#0ABAB5" transparent opacity={strength * 0.22} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Neutral studio reflections for the steel. Teal stays on the floor and edges. */
function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const texture = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.6;
    return () => {
      scene.environment = null;
      texture.dispose();
      generator.dispose();
    };
  }, [gl, scene]);

  return null;
}

function Lighting({ compact }: { compact: boolean }) {
  const shadowMap = compact ? 1024 : 2048;

  return (
    <>
      <ambientLight intensity={0.22} />
      <hemisphereLight args={['#e6efec', '#0d0f10', 0.5]} />

      <rectAreaLight args={['#fff8ef', 1.6, 10, 6]} position={[0, 5.4, 0.4]} rotation={[-Math.PI / 2, 0, 0]} />

      <directionalLight
        position={[-3.5, 9, 4]}
        intensity={1.5}
        color="#fff9f0"
        castShadow
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={0.5}
        shadow-camera-far={28}
        shadow-bias={-0.0004}
        shadow-radius={4}
      />

      <pointLight position={[-7, 3.2, 3.5]} color="#e2ebe8" intensity={12} distance={22} decay={2} />
      <pointLight position={[7, 3.4, 0]} color="#e8ebea" intensity={10} distance={22} decay={2} />

      <directionalLight position={[0, 6, -8]} color="#cfe6e2" intensity={0.8} />

      <spotLight
        position={[-7.5, 5.5, 4.5]}
        color="#0ABAB5"
        intensity={16}
        distance={18}
        angle={0.62}
        penumbra={1}
        decay={2}
      />
      <pointLight position={[3.2, 2.5, -3]} color="#0C9990" intensity={7} distance={8} decay={2} />
    </>
  );
}

function Room({ compact }: { compact: boolean }) {
  return (
    <>
      <color attach="background" args={['#080a0b']} />
      <Lighting compact={compact} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 9.2]} />
        <meshStandardMaterial color="#101314" roughness={0.55} metalness={0} />
      </mesh>

      <gridHelper args={[12, 12, '#263234', '#1c2426']} position={[0, 0.006, 0]} material-transparent material-opacity={0.22} />

      <mesh position={[0, 1.7, -4.6]} receiveShadow>
        <boxGeometry args={[12, 3.4, 0.12]} />
        <meshStandardMaterial color="#101315" roughness={0.78} metalness={0.14} />
      </mesh>
      <mesh position={[-6, 1.7, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[9.2, 3.4, 0.12]} />
        <meshStandardMaterial color="#0e1113" roughness={0.8} metalness={0.12} />
      </mesh>

      <mesh position={[-1.55, 1.5, -4.52]}>
        <boxGeometry args={[7.7, 1.15, 0.035]} />
        <meshStandardMaterial color="#8d9799" metalness={0.9} roughness={0.28} />
      </mesh>

      <mesh position={[0, 0.045, -4.5]}>
        <boxGeometry args={[11.7, 0.022, 0.035]} />
        <meshBasicMaterial color="#0ABAB5" toneMapped={false} />
      </mesh>
      <mesh position={[-5.95, 0.045, 0]}>
        <boxGeometry args={[0.035, 0.022, 8.9]} />
        <meshBasicMaterial color="#0ABAB5" toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.62, -4.53]}>
        <boxGeometry args={[11.2, 0.018, 0.025]} />
        <meshBasicMaterial color="#0C9990" transparent opacity={0.6} toneMapped={false} />
      </mesh>

      <ContactShadows position={[0, 0.012, 0]} scale={13} resolution={compact ? 256 : 512} blur={2.6} opacity={0.5} far={4} />
    </>
  );
}

function KitchenScene({
  activeLayers,
  selectedItem,
  focusItem,
  reducedMotion,
  autoRotate,
  panMode,
  onPick,
  apiRef,
}: Omit<KitchenModelCanvasProps, 'onDismiss'>) {
  const controlsRef = useRef<ControlsHandle | null>(null);
  const { camera, size } = useThree();
  const aspect = size.width / size.height;
  const compact = size.width < 720;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const selectedModel = selectedItem ? findShowroomModel(selectedItem) : undefined;
  const reserveFacility = activeLayers[5];

  useCursor(Boolean(hoveredId));

  useEffect(() => {
    const pose = homePose(aspect);
    camera.position.copy(pose.position);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.copy(pose.target);
      controls.update();
    }
  }, [aspect, camera]);

  useEffect(() => {
    apiRef.current = {
      zoomIn: () => controlsRef.current?.dollyIn(1.18),
      zoomOut: () => controlsRef.current?.dollyOut(1.18),
      reset: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        const pose = homePose(aspect);
        camera.position.copy(pose.position);
        controls.target.copy(pose.target);
        controls.update();
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, aspect]);

  return (
    <>
      <StudioEnvironment />
      <Room compact={compact} />

      {LAYERS.map((layer, index) => {
        if (!activeLayers[index]) return null;

        return (
          <group key={layer.id}>
            {modelsForLayer(index).map((model) => (
              <Suspense key={model.id} fallback={null}>
                <ModelInstance
                  model={model}
                  selected={selectedItem === model.id}
                  focused={focusItem === model.id}
                  dimmed={Boolean(selectedItem) && selectedItem !== model.id}
                  interactive
                  onPick={onPick}
                  onHover={setHoveredId}
                />
              </Suspense>
            ))}
          </group>
        );
      })}

      {reserveFacility && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.3, 0.011, 3.55]}>
          <planeGeometry args={[2.5, 1.5]} />
          <meshBasicMaterial color="#0ABAB5" transparent opacity={0.07} depthWrite={false} />
        </mesh>
      )}

      {selectedModel && <SelectionRing model={selectedModel} reducedMotion={reducedMotion} strength={0.95} />}
      {focusItem && focusItem !== selectedItem && findShowroomModel(focusItem) && (
        <SelectionRing model={findShowroomModel(focusItem)!} reducedMotion={reducedMotion} strength={0.45} />
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enableZoom
        zoomSpeed={0.8}
        enablePan
        panSpeed={0.8}
        screenSpacePanning
        enableRotate={!panMode}
        mouseButtons={
          panMode
            ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
            : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
        }
        touches={
          panMode
            ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }
            : { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
        }
        rotateSpeed={0.55}
        autoRotate={autoRotate && !reducedMotion && !panMode}
        autoRotateSpeed={0.5}
        minPolarAngle={0.42}
        maxPolarAngle={1.36}
        minDistance={10}
        maxDistance={32}
        target={TARGET}
      />
    </>
  );
}

function SceneProgress() {
  const { active, progress } = useProgress();

  return (
    <div className="ks3d-scene-loading" data-active={active} role="status" aria-live="polite">
      <span className="ks3d-scene-loading-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${Math.max(0.04, progress / 100)})` }} />
      </span>
      {active ? `Loading 3D kitchen · ${Math.round(progress)}%` : '3D kitchen ready'}
    </div>
  );
}

export default function KitchenModelCanvas({ onDismiss, ...props }: KitchenModelCanvasProps) {
  const compact = typeof window !== 'undefined' && window.matchMedia('(max-width: 719px)').matches;
  const start = homePose(compact ? 1.33 : 1.78);

  return (
    <div className="ks3d-canvas-wrap">
      <Canvas
        shadows
        dpr={[1, compact ? 1.35 : 1.75]}
        camera={{ position: start.position.toArray(), fov: 34, near: 0.1, far: 80 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
          gl.setClearAlpha(0);
        }}
        onPointerMissed={onDismiss}
        style={{ width: '100%', height: '100%' }}
      >
        <KitchenScene {...props} />
      </Canvas>
      <SceneProgress />
    </div>
  );
}
