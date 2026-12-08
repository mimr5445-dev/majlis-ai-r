import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** يقرأ ملف GLB/GLTF من ذاكرة المتصفح. */
export function parseGLTF(buffer: ArrayBuffer): Promise<THREE.Group> {
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (gltf) => resolve(gltf.scene as unknown as THREE.Group),
      (error) => reject(error instanceof Error ? error : new Error('تعذّرت قراءة الملف')),
    );
  });
}

/** يجد أكبر شبكة في المشهد (الشخصية الأساسية). */
export function findMainMesh(root: THREE.Object3D): THREE.Mesh | null {
  let best: THREE.Mesh | null = null;
  let bestCount = -1;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const count = mesh.geometry.getAttribute('position')?.count ?? 0;
      if (count > bestCount) {
        bestCount = count;
        best = mesh;
      }
    }
  });
  return best;
}
