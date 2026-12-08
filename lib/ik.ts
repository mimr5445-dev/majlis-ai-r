import * as THREE from 'three';

/**
 * يحلّ نظام عظميّ من عظمين (ذراع أو ساق) ليصل الطرف النهائي إلى هدف معيّن.
 * يُستخدم للتفاعل بالسحب (Inverse Kinematics).
 */
function aimBone(bone: THREE.Object3D, fromDir: THREE.Vector3, toDir: THREE.Vector3): void {
  const from = fromDir.clone().normalize();
  const to = toDir.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(from, to);

  const parentQ = new THREE.Quaternion();
  bone.parent!.getWorldQuaternion(parentQ);

  const oldWorldQ = new THREE.Quaternion();
  bone.getWorldQuaternion(oldWorldQ);

  const newWorldQ = q.multiply(oldWorldQ);
  bone.quaternion.copy(parentQ.clone().invert().multiply(newWorldQ));
  bone.updateWorldMatrix(true, false);
}

export interface IKResult {
  changed: boolean;
}

export function solveTwoBoneIK(
  root: THREE.Bone,
  mid: THREE.Bone,
  end: THREE.Bone,
  target: THREE.Vector3,
  pole: THREE.Vector3,
): IKResult {
  root.updateWorldMatrix(true, false);
  mid.updateWorldMatrix(true, false);
  end.updateWorldMatrix(true, false);

  const p0 = root.getWorldPosition(new THREE.Vector3());
  const p1 = mid.getWorldPosition(new THREE.Vector3());
  const p2 = end.getWorldPosition(new THREE.Vector3());

  const L1 = p0.distanceTo(p1);
  const L2 = p1.distanceTo(p2);
  const maxD = Math.max(L1 + L2 - 1e-4, 1e-4);

  const toTarget = new THREE.Vector3().subVectors(target, p0);
  let dist = toTarget.length();
  if (dist > maxD) {
    toTarget.multiplyScalar(maxD / dist);
    dist = maxD;
  }
  if (dist < 1e-4) return { changed: false };
  const dir = toTarget.clone().normalize();

  // مستوى الانحناء يُحدده متجه القطب (pole) لاختيار اتجاه المرفق/الركبة.
  const n = new THREE.Vector3().crossVectors(dir, pole);
  if (n.lengthSq() < 1e-8) n.set(0, 0, 1);
  n.normalize();

  const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const angleA = Math.acos(cosA);

  const upperDir = dir.clone().applyAxisAngle(n, angleA);
  const fromUpper = new THREE.Vector3().subVectors(p1, p0).normalize();
  aimBone(root, fromUpper, upperDir);

  root.updateWorldMatrix(true, false);
  const p1b = mid.getWorldPosition(new THREE.Vector3());
  const forearmDir = new THREE.Vector3().subVectors(target, p1b).normalize();
  const fromFore = new THREE.Vector3().subVectors(p2, p1).normalize();
  aimBone(mid, fromFore, forearmDir);

  return { changed: true };
}

/**  mapping من اسم الطرف إلى (الجذر، المنتصف، الطرف، القطب). */
export function ikChainFor(
  bones: Map<string, THREE.Bone>,
  limbName: 'hand_L' | 'hand_R' | 'foot_L' | 'foot_R',
): { root: THREE.Bone; mid: THREE.Bone; end: THREE.Bone; pole: THREE.Vector3 } | null {
  const map: Record<string, [string, string, string]> = {
    hand_L: ['shoulder_L', 'upperArm_L', 'hand_L'],
    hand_R: ['shoulder_R', 'upperArm_R', 'hand_R'],
    foot_L: ['thigh_L', 'shin_L', 'foot_L'],
    foot_R: ['thigh_R', 'shin_R', 'foot_R'],
  };
  const [rootName, midName, endName] = map[limbName];
  const root = bones.get(rootName);
  const mid = bones.get(midName);
  const end = bones.get(endName);
  if (!root || !mid || !end) return null;
  // المرفق ينحني للخلف، والركبة للأمام — القطبية تحدّد ذلك.
  const pole = limbName.startsWith('hand')
    ? new THREE.Vector3(0, 0, 1)
    : new THREE.Vector3(0, 0, 1);
  return { root, mid, end, pole };
}
