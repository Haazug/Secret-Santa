import { ConsentBanner } from '@/components/consent-banner'
import { AnalyticsGate } from '@/components/analytics-gate'
import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Naskh_Arabic, Unbounded } from 'next/font/google'
import './globals.css'

const bodyFont = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const displayFont = Unbounded({ subsets: ['latin'], variable: '--font-unbounded', display: 'swap', weight: ['600', '700'] })
const arabicFont = Noto_Naskh_Arabic({ subsets: ['arabic', 'latin'], variable: '--font-arabic', display: 'swap' })

export const metadata: Metadata = {
  title: 'Amigo oculto — uma surpresa partilhada',
  description: 'Organiza o teu amigo oculto, tira nomes e encontra sugestões de presentes pensadas para cada pessoa.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#121212',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-PT" className={`bg-background ${bodyFont.variable} ${displayFont.variable} ${arabicFont.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <ConsentBanner />
        <AnalyticsGate />
      </body>
    </html>
  )
}
