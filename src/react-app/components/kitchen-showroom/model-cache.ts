import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getAssetUrl } from '../../utils';

/**
 * Shared loader for the showroom GLBs.
 *
 * One promise per file, so the kitchen and the equipment explorer reuse the
 * same download. A failed file resolves to null with a development warning
 * instead of throwing: one missing model must not stop the rest rendering.
 */
const cache = new Map<string, Promise<THREE.Group | null>>();
const loader = new GLTFLoader();

export function loadShowroomModel(file: string): Promise<THREE.Group | null> {
  const cached = cache.get(file);
  if (cached) return cached;

  const promise = loader
    .loadAsync(getAssetUrl(`models/showroom/${file}`))
    .then((gltf) => gltf.scene)
    .catch((error: unknown) => {
      if (import.meta.env.DEV) console.warn(`[showroom] Could not load ${file}`, error);
      return null;
    });

  cache.set(file, promise);
  return promise;
}

export interface ShowroomInstance {
  object: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  baseColors: Map<THREE.MeshStandardMaterial, THREE.Color>;
}

/**
 * Per-instance clone with corrected materials. Geometry stays shared with the
 * cache; only materials are cloned, so a highlight never leaks between copies.
 *
 * The source GLBs ship "metal" without a metallicFactor (so it defaults to
 * fully metallic) and "glass" as a bright metallic surface. Both are corrected
 * here rather than by editing the files.
 */
export function cloneShowroomInstance(scene: THREE.Group): ShowroomInstance {
  const object = scene.clone(true);
  const materials: THREE.MeshStandardMaterial[] = [];
  const baseColors = new Map<THREE.MeshStandardMaterial, THREE.Color>();

  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;

    const cloneMaterial = (source: THREE.Material) => {
      const material = source.clone() as THREE.MeshStandardMaterial;
      const name = source.name;

      if (name === 'metal') {
        material.metalness = 1;
        material.roughness = 0.34;
        material.color.set('#d4d9db');
      } else if (name === 'glass') {
        material.metalness = 0;
        material.roughness = 0.06;
        material.color.set('#1b2326');
      }

      material.envMapIntensity = 1;
      materials.push(material);
      baseColors.set(material, material.color.clone());
      return material;
    };

    const isGlass = Array.isArray(mesh.material)
      ? mesh.material.some((m) => m.name === 'glass')
      : mesh.material?.name === 'glass';
    mesh.castShadow = !isGlass;
    mesh.receiveShadow = true;
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(cloneMaterial)
      : cloneMaterial(mesh.material);
  });

  return { object, materials, baseColors };
}
