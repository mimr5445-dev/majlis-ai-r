'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import Viewer from './Viewer';
import { buildDefaultCharacter } from '@/lib/defaultCharacter';
import { geometryInWorld, RiggedCharacter, scaledJoints } from '@/lib/rig';
import { buildAnimationLibrary, type AnimationDef } from '@/lib/animations';
import { findMainMesh, parseGLTF } from '@/lib/loader';
import { exportCharacterGLB } from '@/lib/export';
import { POSES, applyPose, type Pose } from '@/lib/poses';

const BONE_LABELS: Record<string, string> = {
  hips: 'الحوض',
  spine: 'العمود الفقري',
  chest: 'الصدر',
  neck: 'الرقبة',
  head: 'الرأس',
  head_end: 'نهاية الرأس',
  shoulder_L: 'الكتف الأيسر',
  upperArm_L: 'العضد الأيسر',
  forearm_L: 'الساعد الأيسر',
  hand_L: 'اليد اليسرى',
  shoulder_R: 'الكتف الأيمن',
  upperArm_R: 'العضد الأيمن',
  forearm_R: 'الساعد الأيمن',
  hand_R: 'اليد اليمنى',
  thigh_L: 'الفخذ الأيسر',
  shin_L: 'الساق اليسرى',
  foot_L: 'القدم اليسرى',
  toe_L: 'أصابع القدم اليسرى',
  thigh_R: 'الفخذ الأيمن',
  shin_R: 'الساق اليمنى',
  foot_R: 'القدم اليمنى',
  toe_R: 'أصابع القدم اليمنى',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-edge bg-ink/60 p-3">
      <h3 className="mb-3 text-sm font-bold text-cyan-300">{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Btn({
  children,
  onClick,
  variant = 'ghost',
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'ghost' | 'primary' | 'warn';
  disabled?: boolean;
}) {
  const styles = {
    ghost: 'bg-edge/70 hover:bg-edge text-slate-100',
    primary: 'bg-cyan-500/90 hover:bg-cyan-400 text-slate-950 font-bold',
    warn: 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-200',
  } as const;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full rounded-xl px-3 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-slate-200">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-cyan-400' : 'bg-edge'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
            checked ? 'right-0.5' : 'right-[22px]'
          }`}
        />
      </button>
    </label>
  );
}

function BoneRotator({
  char,
  boneName,
  onManual,
}: {
  char: RiggedCharacter;
  boneName: string;
  onManual: () => void;
}) {
  const bone = char.bones.get(boneName);
  const [rot, setRot] = useState<[number, number, number]>([0, 0, 0]);

  useEffect(() => {
    if (!bone) return;
    setRot([
      Math.round(THREE.MathUtils.radToDeg(bone.rotation.x)),
      Math.round(THREE.MathUtils.radToDeg(bone.rotation.y)),
      Math.round(THREE.MathUtils.radToDeg(bone.rotation.z)),
    ]);
  }, [bone, boneName]);

  if (!bone) return null;

  const axes = [
    { key: 'X', color: 'text-rose-300' },
    { key: 'Y', color: 'text-emerald-300' },
    { key: 'Z', color: 'text-sky-300' },
  ] as const;

  const setAxis = (axis: 0 | 1 | 2, value: number) => {
    const next: [number, number, number] = [rot[0], rot[1], rot[2]];
    next[axis] = value;
    setRot(next);
    bone.rotation.set(
      THREE.MathUtils.degToRad(next[0]),
      THREE.MathUtils.degToRad(next[1]),
      THREE.MathUtils.degToRad(next[2]),
    );
    onManual();
  };

  return (
    <div className="space-y-2 rounded-xl bg-edge/40 p-2">
      <div className="text-xs text-slate-400">
        تدوير <span className="font-bold text-amber-300">{BONE_LABELS[boneName] ?? boneName}</span>
      </div>
      {axes.map((axis, i) => (
        <div key={axis.key} className="flex items-center gap-2">
          <span className={`w-4 text-xs font-bold ${axis.color}`}>{axis.key}</span>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={rot[i]}
            onChange={(e) => setAxis(i as 0 | 1 | 2, Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer"
          />
          <span className="w-10 text-left text-xs tabular-nums text-slate-300">{rot[i]}°</span>
        </div>
      ))}
    </div>
  );
}

export default function Studio() {
  const [char, setChar] = useState<RiggedCharacter | null>(null);
  const [animList, setAnimList] = useState<AnimationDef[]>([]);
  const [animation, setAnimation] = useState<string | null>('idle');
  const [activePose, setActivePose] = useState<string | null>(null);
  const [selectedBone, setSelectedBone] = useState<string | null>(null);
  const [ikEnabled, setIkEnabled] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [status, setStatus] = useState('جاهز');
  const [modelName, setModelName] = useState('الشخصية الافتراضية');
  const [vertexCount, setVertexCount] = useState(0);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // بناء الشخصية الافتراضية عند الإقلاع
  useEffect(() => {
    const { geometry, height } = buildDefaultCharacter();
    const { clips, list } = buildAnimationLibrary();
    const rig = new RiggedCharacter(geometry, scaledJoints(height), height, clips);
    setChar(rig);
    setAnimList(list);
    setVertexCount(geometry.getAttribute('position').count);
    setStatus('تم توليد هيكل الشخصية الافتراضية تلقائيًا');
    return () => rig.dispose();
  }, []);

  const loadDefault = () => {
    if (char) char.dispose();
    const { geometry, height } = buildDefaultCharacter();
    const { clips } = buildAnimationLibrary();
    const rig = new RiggedCharacter(geometry, scaledJoints(height), height, clips);
    setChar(rig);
    setVertexCount(geometry.getAttribute('position').count);
    setModelName('الشخصية الافتراضية');
    setSelectedBone(null);
    setActivePose(null);
    setStatus('تمت إعادة الشخصية الافتراضية');
  };

  const handlePose = (pose: Pose | null) => {
    if (!char) return;
    applyPose(char, pose);
    setAnimation(null);
    setActivePose(pose?.name ?? null);
  };

  const handleFile = async (file: File) => {
    setStatus('جارٍ تحليل الملف…');
    try {
      const buffer = await file.arrayBuffer();
      const scene = await parseGLTF(buffer);
      scene.updateMatrixWorld(true);
      const mesh = findMainMesh(scene);
      if (!mesh) {
        setStatus('لم يُعثر على شبكة في الملف');
        return;
      }
      let geo = geometryInWorld(mesh);
      geo.computeBoundingBox();
      const box = geo.boundingBox!;
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);
      const height = Math.max(size.y, 1e-4);
      const scale = 2 / height;
      const matrix = new THREE.Matrix4().makeScale(scale, scale, scale);
      matrix.multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));
      geo.applyMatrix4(matrix);
      geo.computeBoundingBox();

      const { clips } = buildAnimationLibrary();
      const rig = new RiggedCharacter(geo, scaledJoints(2), 2, clips);
      if (char) char.dispose();
      setChar(rig);
      setVertexCount(geo.getAttribute('position').count);
      setModelName(file.name);
      setSelectedBone(null);
      setActivePose(null);
      setStatus(`تم توليد الهيكل تلقائيًا للنموذج: ${file.name}`);
    } catch (err) {
      console.error(err);
      setStatus('تعذّرت قراءة الملف — تأكد أنه GLB/GLTF صالح');
    }
  };

  const handleExport = async () => {
    if (!char) return;
    setStatus('جارٍ التصدير…');
    try {
      const blob = await exportCharacterGLB(char.mesh, Object.values(char.clips));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'character.glb';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus('تم تصدير character.glb');
    } catch (err) {
      console.error(err);
      setStatus('فشل التصدير');
    }
  };

  const stopAnimation = () => setAnimation(null);

  const boneNames = char ? Array.from(char.bones.keys()) : [];

  return (
    <div className="flex h-screen w-full flex-col bg-ink">
      {/* الترويسة */}
      <header className="flex items-center justify-between border-b border-edge bg-panel/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 text-xl">
            🦴
          </div>
          <div>
            <h1 className="text-base font-black leading-tight sm:text-lg">
              مجسّم الشخصيات ثلاثية الأبعاد
            </h1>
            <p className="text-xs text-slate-400">
              هيكل عظمي تلقائي · حركات احترافية · تفاعل بالسحب (IK) · تصدير GLB
            </p>
          </div>
        </div>
        <div className="hidden text-left text-xs text-slate-400 sm:block">
          <div>النموذج: <span className="text-slate-200">{modelName}</span></div>
          <div>الرؤوس: <span className="text-slate-200">{vertexCount.toLocaleString('ar')}</span></div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* اللوحة الجانبية */}
        <aside className="panel-scroll w-[330px] shrink-0 space-y-3 overflow-y-auto border-l border-edge bg-panel/60 p-3">
          <div className="rounded-xl bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">{status}</div>

          <Section title="النموذج">
            <div className="grid grid-cols-2 gap-2">
              <Btn onClick={loadDefault}>افتراضي</Btn>
              <Btn variant="primary" onClick={() => fileRef.current?.click()}>
                رفع GLB
              </Btn>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".glb,.gltf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
            <p className="text-[11px] leading-relaxed text-slate-500">
              ارفع نموذج GLB/GLTF (مهدرج أو لا). إن لم يكن مهيكلًا، يُولَّد له هيكل بشري تلقائيًا
              مع أوزان تغطية محسوبة من الهندسة.
            </p>
          </Section>

          <Section title="الهيكل العظمي">
            <div className="flex items-center justify-between text-sm text-slate-300">
              <span>عدد العظام</span>
              <span className="font-bold text-cyan-300">{boneNames.length}</span>
            </div>
            <Btn onClick={() => char?.resetPose()}>إعادة الوضعية</Btn>
          </Section>

          <Section title="الحركات">
            <div className="grid grid-cols-3 gap-2">
              {animList.map((a) => (
                <button
                  key={a.name}
                  type="button"
                  onClick={() => setAnimation(a.name)}
                  className={`rounded-xl px-2 py-2 text-xs transition ${
                    animation === a.name
                      ? 'bg-cyan-400 font-bold text-slate-950'
                      : 'bg-edge/70 hover:bg-edge text-slate-100'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <Btn
              variant="warn"
              onClick={() => {
                stopAnimation();
                setActivePose(null);
              }}
            >
              إيقاف الحركة
            </Btn>
          </Section>

          <Section title="وضعيات سريعة">
            <div className="grid grid-cols-3 gap-2">
              {POSES.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handlePose(p)}
                  className={`rounded-xl px-2 py-2 text-xs transition ${
                    activePose === p.name
                      ? 'bg-violet-400 font-bold text-slate-950'
                      : 'bg-edge/70 hover:bg-edge text-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <Btn variant="ghost" onClick={() => handlePose(null)}>
              إعادة ضبط الوضعية
            </Btn>
          </Section>

          <Section title="التفاعل والعظام">
            <Toggle label="تفاعل السحب (IK)" checked={ikEnabled} onChange={setIkEnabled} />
            <p className="text-[11px] leading-relaxed text-slate-500">
              اسحب نقاط اليدين أو القدمين الزرقاء في المشهد لتحريك الطرف كاملًا.
            </p>
            <select
              value={selectedBone ?? ''}
              onChange={(e) => setSelectedBone(e.target.value || null)}
              className="w-full rounded-xl border border-edge bg-ink px-3 py-2 text-sm text-slate-100"
            >
              <option value="">— اختر عظمًا للتحكم اليدوي —</option>
              {boneNames.map((n) => (
                <option key={n} value={n}>
                  {BONE_LABELS[n] ?? n}
                </option>
              ))}
            </select>
            {selectedBone && char ? (
              <BoneRotator char={char} boneName={selectedBone} onManual={stopAnimation} />
            ) : null}
          </Section>

          <Section title="العرض">
            <Toggle label="إظهار العظام" checked={showSkeleton} onChange={setShowSkeleton} />
            <Toggle label="عرض سلكي" checked={wireframe} onChange={setWireframe} />
            <Toggle label="دوران تلقائي" checked={autoRotate} onChange={setAutoRotate} />
          </Section>

          <Section title="التصدير">
            <Btn variant="primary" onClick={handleExport} disabled={!char}>
              تصدير GLB (عظام + حركات)
            </Btn>
            <p className="text-[11px] text-slate-500">
              الملف الناتج يفتح في Blender أو Unity أو أي محرك ثلاثي الأبعاد.
            </p>
          </Section>
        </aside>

        {/* المشهد */}
        <main className="relative flex-1">
          {char ? (
            <Viewer
              char={char}
              animation={animation}
              selectedBone={selectedBone}
              onSelectBone={setSelectedBone}
              ikEnabled={ikEnabled}
              showSkeleton={showSkeleton}
              wireframe={wireframe}
              autoRotate={autoRotate}
              onInteract={stopAnimation}
              onDraggingChange={setDragging}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400">
              جارٍ تجهيز الاستوديو…
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 right-3 rounded-xl bg-ink/70 px-3 py-2 text-[11px] leading-relaxed text-slate-400 backdrop-blur">
            اسحب للتدوير · عجلة الفأرة للتقريب · انقر عظمًا لتحديده · اسحب النقاط الزرقاء للـ IK
          </div>
        </main>
      </div>
    </div>
  );
}
