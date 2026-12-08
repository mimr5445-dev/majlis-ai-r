import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const DEFAULT_HEIGHT = 2;

function limb(
  a: THREE.Vector3,
  b: THREE.Vector3,
  rBottom: number,
  rTop: number,
  segments = 14,
): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(rTop, rBottom, len, segments, 1, false);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize(),
  );
  geo.applyQuaternion(q);
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  geo.translate(mid.x, mid.y, mid.z);
  return geo;
}

function box(
  w: number,
  h: number,
  d: number,
  center: THREE.Vector3,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  geo.translate(center.x, center.y, center.z);
  return geo;
}

/**
 * يبني شخصية بشرية افتراضية بسيطة من أشكال أولية،
 * حتى يعمل التطبيق فورًا دون الحاجة لرفع نموذج.
 */
export function buildDefaultCharacterGeometry(): THREE.BufferGeometry {
  const H = DEFAULT_HEIGHT;
  const parts: THREE.BufferGeometry[] = [];

  const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

  // الجذع
  parts.push(box(0.34, 0.4, 0.2, v(0, 1.24, 0))); // الصدر
  parts.push(box(0.3, 0.2, 0.19, v(0, 1.02, 0))); // الحوض
  parts.push(box(0.12, 0.12, 0.12, v(0, 1.58, 0))); // الرقبة

  // الرأس
  const head = new THREE.SphereGeometry(0.15, 24, 18);
  head.translate(0, 1.76, 0);
  parts.push(head);

  // الذراعان
  for (const side of [-1, 1]) {
    const s = side;
    parts.push(limb(v(s * 0.18, 1.56), v(s * 0.22, 1.28), 0.075, 0.062)); // العضد
    parts.push(limb(v(s * 0.22, 1.28), v(s * 0.24, 1.0), 0.062, 0.05)); // الساعد
    const hand = new THREE.SphereGeometry(0.06, 16, 12);
    hand.translate(s * 0.24, 0.88, 0);
    parts.push(hand);
  }

  // الساقان
  for (const side of [-1, 1]) {
    const s = side;
    parts.push(limb(v(s * 0.11, 1.04), v(s * 0.12, 0.56), 0.1, 0.08)); // الفخذ
    parts.push(limb(v(s * 0.12, 0.56), v(s * 0.12, 0.14), 0.08, 0.06)); // الساق
    parts.push(box(0.11, 0.07, 0.26, v(s * 0.12, 0.05, 0.07))); // القدم
  }

  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error('تعذّر دمج هندسة الشخصية الافتراضية');
  parts.forEach((p) => p.dispose());
  return merged;
}

/** يبني شخصية افتراضية كاملة (هندسة + مفاصل). */
export function buildDefaultCharacter() {
  const geometry = buildDefaultCharacterGeometry();
  return { geometry, height: DEFAULT_HEIGHT };
}
