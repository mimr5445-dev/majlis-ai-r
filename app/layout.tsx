import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'مجسّم الشخصيات ثلاثية الأبعاد',
  description:
    'توليد هيكل عظمي تلقائي للشخصيات ثلاثية الأبعاد، مع حركات إجرائية وتفاعلات احترافية (سحب بالـ IK) وتصدير GLB.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0b0f19',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
