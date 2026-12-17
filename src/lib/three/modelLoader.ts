import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface LoadModelOptions {
  targetHeight?: number;
  targetScale?: number;
  groundY?: number;
  /** Optional callback to customize cloned materials (e.g., tinting foliage to Hoa Mai / Hoa Đào) */
  customizeMaterial?: (mat: THREE.MeshStandardMaterial, meshName: string) => void;
}

const loader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group>>();

function loadTemplate(url: string): Promise<THREE.Group> {
  const existing = templateCache.get(url);
  if (existing) return existing;

  const promise = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        templateCache.delete(url);
        reject(err);
      }
    );
  });

  templateCache.set(url, promise);
  return promise;
}

export async function loadNormalizedModel(
  url: string,
  options: LoadModelOptions = {}
): Promise<{ group: THREE.Group; ownedMaterials: THREE.Material[] }> {
  const template = await loadTemplate(url);
  const clone = template.clone(true);
  const ownedMaterials: THREE.Material[] = [];

  clone.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    if (options.customizeMaterial) {
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => {
          const cloned = m.clone();
          ownedMaterials.push(cloned);
          if (cloned instanceof THREE.MeshStandardMaterial) {
            options.customizeMaterial?.(cloned, obj.name);
          }
          return cloned;
        });
      } else if (obj.material) {
        const cloned = obj.material.clone();
        ownedMaterials.push(cloned);
        if (cloned instanceof THREE.MeshStandardMaterial) {
          options.customizeMaterial(cloned, obj.name);
        }
        obj.material = cloned;
      }
    }
  });

  // Reset transform before measuring bounding box
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);

  const initialBox = new THREE.Box3().setFromObject(clone);
  const initialSize = new THREE.Vector3();
  initialBox.getSize(initialSize);

  if (options.targetHeight && initialSize.y > 0.0001) {
    const s = options.targetHeight / initialSize.y;
    clone.scale.setScalar(s);
  } else if (options.targetScale) {
    clone.scale.setScalar(options.targetScale);
  }

  clone.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  const groundY = options.groundY ?? 0;
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y += groundY - scaledBox.min.y;

  const wrapper = new THREE.Group();
  wrapper.add(clone);

  return { group: wrapper, ownedMaterials };
}
