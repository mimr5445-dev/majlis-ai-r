import type { Metadata, Viewport } from 'next'
import './globals.css'
import 'highlight.js/styles/github-dark.css'

export const metadata: Metadata = {
  title: 'مجلس العقول · رحلة تفكير',
  description:
    'تطبيق ذكاء اصطناعي يحاكي رحلة تفكير جماعية بـ 20 عقلًا، مدعوم بـ Gemini.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0b1020',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  )
}
