import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

/** يصدّر الشخصية (الشبكة + العظام + الحركات) إلى ملف GLB. */
export async function exportCharacterGLB(
  object: THREE.Object3D,
  animations: THREE.AnimationClip[] = [],
): Promise<Blob> {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      object,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }));
        } else {
          resolve(new Blob([JSON.stringify(result)], { type: 'model/gltf+json' }));
        }
      },
      (error) => reject(error instanceof Error ? error : new Error(String(error))),
      { binary: true, animations },
    );
  });
}
