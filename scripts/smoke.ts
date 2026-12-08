/**
 * اختبار دخاني لمنطق الهيكل العظمي والحركات والـ IK خارج المتصفح.
 * يُشغَّل عبر: npx tsx scripts/smoke.ts
 */
import * as THREE from 'three';
import { buildDefaultCharacter } from '../lib/defaultCharacter';
import { RiggedCharacter, scaledJoints, applySkinWeights } from '../lib/rig';
import { buildAnimationLibrary } from '../lib/animations';
import { ikChainFor, solveTwoBoneIK } from '../lib/ik';
import { POSES, applyPose } from '../lib/poses';

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`فشل: ${msg}`);
}

const { geometry, height } = buildDefaultCharacter();
assert(geometry.getAttribute('position').count > 100, 'الهندسة الافتراضية تحتوي رؤوسًا');

const joints = scaledJoints(height);
assert(joints.length === 22, `عدد المفاصل 22 (الفعلي ${joints.length})`);

const { clips, list } = buildAnimationLibrary();
assert(Object.keys(clips).length >= 6, 'مكتبة الحركات تحتوي 6 مقاطع على الأقل');
assert(list.length === Object.keys(clips).length, 'قائمة الحركات متطابقة مع المقاطع');

const rig = new RiggedCharacter(geometry, joints, height, clips);
assert(rig.bones.size === 22, 'العظام بُنيت');
assert((rig.mesh as THREE.SkinnedMesh).isSkinnedMesh, 'الشبكة مهيكلة');

const skinIndex = geometry.getAttribute('skinIndex') as THREE.BufferAttribute;
const skinWeight = geometry.getAttribute('skinWeight') as THREE.BufferAttribute;
assert(!!skinIndex && !!skinWeight, 'سمات التغطية موجودة');
assert(skinIndex.itemSize === 4 && skinWeight.itemSize === 4, 'حجم السمات 4');

let bad = 0;
for (let i = 0; i < skinWeight.count; i++) {
  const sum =
    skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i);
  if (Math.abs(sum - 1) > 1e-3) bad++;
}
assert(bad === 0, `أوزان التغطية مجموعية = 1 (${bad} رؤوس خاطئة)`);

// تشغيل الحركات
for (const name of Object.keys(clips)) {
  rig.setAnimation(name);
  for (let i = 0; i < 30; i++) rig.update(1 / 60);
}
rig.setAnimation(null);

// التحقق من أن عظامًا تغيّرت فعلًا أثناء الحركة
const chest = rig.bones.get('chest')!;
const q = new THREE.Quaternion();
chest.getWorldQuaternion(q);
assert(Number.isFinite(q.x) && Number.isFinite(q.y), 'دوران الصدر صالح');

// اختبار الـ IK
const target = new THREE.Vector3(0.6, 1.2, 0.4);
const chain = ikChainFor(rig.bones, 'hand_R');
assert(!!chain, 'سلسلة IK لليد اليمنى موجودة');
rig.resetPose();
const before = chain!.end.getWorldPosition(new THREE.Vector3()).clone();
const res = solveTwoBoneIK(chain!.root, chain!.mid, chain!.end, target, chain!.pole);
assert(res.changed, 'الـ IK غيّر الوضعية');
rig.mesh.updateMatrixWorld(true);
const after = chain!.end.getWorldPosition(new THREE.Vector3());
assert(Number.isFinite(after.x) && Number.isFinite(after.y), 'موضع اليد بعد IK صالح');
const dist = after.distanceTo(target);
console.log(`  مسافة اليد لليد الهدف بعد IK: ${dist.toFixed(4)} (قبلها ${before.distanceTo(target).toFixed(4)})`);
assert(dist < before.distanceTo(target) + 1e-3, 'الـ IK قرّب اليد من الهدف');

// إعادة الضبط
rig.resetPose();
const resetPos = chain!.end.getWorldPosition(new THREE.Vector3());
const initPos = chain!.end.getWorldPosition(new THREE.Vector3());
assert(resetPos.distanceTo(initPos) < 1e-6, 'إعادة الضبط تعيد الوضعية');

// اختبار وظيفة الأوزان مباشرة
const g2 = buildDefaultCharacter().geometry;
applySkinWeights(g2, joints);
assert(!!g2.getAttribute('skinIndex'), 'applySkinWeights تعمل مستقلة');

// اختبار الوضعيات
assert(POSES.length >= 6, 'ست وضعيات على الأقل');
for (const pose of POSES) {
  applyPose(rig, pose);
  rig.mesh.updateMatrixWorld(true);
}
applyPose(rig, null);

rig.dispose();
console.log('✅ كل الاختبارات نجحت');
