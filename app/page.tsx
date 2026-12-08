'use client';

import dynamic from 'next/dynamic';

const Studio = dynamic(() => import('@/components/Studio'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-ink text-slate-300">
      جارٍ تحميل الاستوديو…
    </div>
  ),
});

export default function Page() {
  return <Studio />;
}
