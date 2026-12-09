import { use, useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { cloneShowroomInstance, loadShowroomModel } from '../model-cache';
import type { ExplorerComponent, ExplorerModel } from './explorer-config';

export interface AssemblyMetrics {
  centre: [number, number, number];
  /** Fits the assembled model. */
  radius: number;
  /** Centre of the exploded bounds, so the separation stays balanced. */
  explodedCentre: [number, number, number];
  /** Fits every component at its exploded offset, around explodedCentre. */
  explodedRadius: number;
}

interface Part {
  id: string;
  label: string;
  description: string;
  group: THREE.Group;
  offset: THREE.Vector3;
  materials: THREE.MeshStandardMaterial[];
  baseColors: Map<THREE.MeshStandardMaterial, THREE.Color>;
  centre: THREE.Vector3;
  top: number;
  delay: number;
  progress: number;
}

interface Built {
  root: THREE.Group;
  parts: Part[];
  metrics: AssemblyMetrics;
}

/** GLTFLoader strips reserved characters from node names, so compare loosely. */
function normaliseName(name: string): string {
  return name.replace(/[\s[\] .:/\\]/g, '').toLowerCase();
}

function findNode(root: THREE.Object3D, name: string): THREE.Object3D | null {
  const wanted = normaliseName(name);
  let found: THREE.Object3D | null = null;
  root.traverse((node) => {
    if (found || node === root) return;
    if (normaliseName(node.name) === wanted) found = node;
  });
  return found;
}

function partIdOf(object: THREE.Object3D): string | null {
  let node: THREE.Object3D | null = object;
  while (node) {
    if (node.name.startsWith('part:')) return node.name.slice('part:'.length);
    node = node.parent;
  }
  return null;
}

function build(config: ExplorerModel, scene: THREE.Group): Built {
  const { object, baseColors } = cloneShowroomInstance(scene);
  object.updateMatrixWorld(true);

  // Measure in the model root's own space so offsets and camera targets share
  // one frame even if the GLB root ever carries a transform.
  const rootInverse = object.matrixWorld.clone().invert();

  const parts: Part[] = [];
  const claimed = new Set<THREE.Object3D>();
  const bounds = new THREE.Box3();
  const explodedBounds = new THREE.Box3();

  config.components.forEach((component: ExplorerComponent, index) => {
    const group = new THREE.Group();
    group.name = `part:${component.id}`;
    object.add(group);
    object.updateMatrixWorld(true);

    const nodes: THREE.Object3D[] = [];
    for (const name of component.nodes) {
      const node = findNode(object, name);
      if (!node) {
        if (import.meta.env.DEV) {
          console.warn(`[explorer] ${config.id}: node "${name}" not found in ${config.file}`);
        }
        continue;
      }

      let parent = node.parent;
      let alreadyClaimed = false;
      while (parent) {
        if (claimed.has(parent)) {
          alreadyClaimed = true;
          break;
        }
        parent = parent.parent;
      }
      if (alreadyClaimed) continue;

      nodes.push(node);
    }

    for (const node of nodes) {
      group.attach(node);
      claimed.add(node);
    }

    group.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(group);
    box.applyMatrix4(rootInverse);

    const centre = box.getCenter(new THREE.Vector3());
    const materials: THREE.MeshStandardMaterial[] = [];
    group.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of list) {
        if (material && !materials.includes(material as THREE.MeshStandardMaterial)) {
          materials.push(material as THREE.MeshStandardMaterial);
        }
      }
    });

    const offset = new THREE.Vector3(...component.explode);

    if (!box.isEmpty()) {
      bounds.union(box);
      explodedBounds.union(box.clone().translate(offset));
    }

    parts.push({
      id: component.id,
      label: component.label,
      description: component.description,
      group,
      offset,
      materials,
      baseColors,
      centre,
      top: box.isEmpty() ? 0 : box.max.y,
      delay: index * 0.07,
      progress: 0,
    });
  });

  const assembled = bounds.isEmpty() ? new THREE.Sphere() : bounds.getBoundingSphere(new THREE.Sphere());
  const centre = assembled.center.clone();
  let explodedRadius = Math.max(0.35, assembled.radius);
  // Slight bias toward the assembled centre keeps the camera move small while
  // still balancing parts that all explode in the same direction.
  const explodedCentre = centre.clone();

  if (!explodedBounds.isEmpty()) {
    const { min, max } = explodedBounds;
    const raw = min.clone().add(max).multiplyScalar(0.5);
    explodedCentre.lerp(raw, 0.75);
    const { min: emin, max: emax } = explodedBounds;
    for (const x of [emin.x, emax.x]) {
      for (const y of [emin.y, emax.y]) {
        for (const z of [emin.z, emax.z]) {
          explodedRadius = Math.max(explodedRadius, explodedCentre.distanceTo(new THREE.Vector3(x, y, z)));
        }
      }
    }
  }

  return {
    root: object,
    parts,
    metrics: {
      centre: [centre.x, centre.y, centre.z],
      radius: Math.max(0.35, assembled.radius),
      explodedCentre: [explodedCentre.x, explodedCentre.y, explodedCentre.z],
      explodedRadius,
    },
  };
}

interface ExplodedAssemblyProps {
  config: ExplorerModel;
  exploded: boolean;
  selectedId: string | null;
  reducedMotion: boolean;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onMetrics: (metrics: AssemblyMetrics) => void;
  onUnavailable: () => void;
}

export default function ExplodedAssembly({
  config,
  exploded,
  selectedId,
  reducedMotion,
  onSelect,
  onHover,
  onMetrics,
  onUnavailable,
}: ExplodedAssemblyProps) {
  const scene = use(loadShowroomModel(config.file));
  const built = useMemo(() => (scene ? build(config, scene) : null), [config, scene]);
  const labelRef = useRef<THREE.Group>(null);
  const hovered = useRef<string | null>(null);
  const elapsed = useRef(0);
  const previousMode = useRef(exploded);
  const metricsSent = useRef(false);

  useEffect(() => {
    if (!built || built.parts.length === 0) onUnavailable();
  }, [built, onUnavailable]);

  useEffect(() => {
    if (!built || built.parts.length === 0 || metricsSent.current) return;
    metricsSent.current = true;
    onMetrics(built.metrics);
  }, [built, onMetrics]);

  // Dim everything except the selected part, and keep its own materials legible.
  useEffect(() => {
    if (!built) return;
    for (const part of built.parts) {
      const isSelected = part.id === selectedId;
      const dim = selectedId && !isSelected ? 0.5 : 1;
      for (const material of part.materials) {
        const base = part.baseColors.get(material);
        if (base) material.color.copy(base).multiplyScalar(dim);
        material.emissive.set(isSelected ? '#0ABAB5' : '#000000');
        material.emissiveIntensity = isSelected ? 0.07 : 0;
      }
    }
  }, [built, selectedId]);

  // Cloned materials belong to this instance; geometry stays in the cache.
  useEffect(() => {
    if (!built) return;
    return () => {
      built.parts.forEach((part) => part.materials.forEach((material) => material.dispose()));
    };
  }, [built]);

  useFrame((_, delta) => {
    if (!built) return;

    if (previousMode.current !== exploded) {
      previousMode.current = exploded;
      elapsed.current = 0;
    }
    elapsed.current += delta;

    for (const part of built.parts) {
      const goal = exploded
        ? elapsed.current >= part.delay
          ? 1
          : 0
        : elapsed.current >= part.delay
          ? 0
          : 1;
      if (reducedMotion) {
        part.progress = goal;
      } else {
        part.progress = THREE.MathUtils.damp(part.progress, goal, 5.5, delta);
      }
      const eased = part.progress * part.progress * (3 - 2 * part.progress);
      part.group.position.copy(part.offset).multiplyScalar(eased);
    }

    const label = labelRef.current;
    if (label) {
      const part = built.parts.find((item) => item.id === selectedId);
      if (part) {
        label.position.copy(
          part.group.localToWorld(new THREE.Vector3(part.centre.x, part.top, part.centre.z)),
        );
      }
    }
  });

  if (!built) return null;

  const selected = built.parts.find((part) => part.id === selectedId);

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const id = partIdOf(event.object);
    if (id === hovered.current) return;
    hovered.current = id;
    onHover(id);
  };

  return (
    <group>
      <primitive
        object={built.root}
        onClick={(event: ThreeEvent<MouseEvent>) => {
          event.stopPropagation();
          const id = partIdOf(event.object);
          if (id) onSelect(id);
        }}
        onPointerMove={handleMove}
        onPointerOut={() => {
          if (hovered.current === null) return;
          hovered.current = null;
          onHover(null);
        }}
      />

      {selected && (
        <group ref={labelRef}>
          <Line
            points={[
              [0, 0.02, 0],
              [0, 0.26, 0],
            ]}
            color="#0ABAB5"
            lineWidth={1}
            transparent
            opacity={0.65}
          />
          <Html position={[0, 0.26, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[40, 30]}>
            <span className="eqx-tag">{selected.label}</span>
          </Html>
        </group>
      )}
    </group>
  );
}
