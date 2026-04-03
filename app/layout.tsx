import type { Metadata, Viewport } from 'next'
import { Playfair_Display, Source_Sans_3 } from 'next/font/google'
import { AuthProvider } from '@/context/AuthContext'
import { Toaster } from 'sonner'
import './globals.css'

// ──────────────────────────────────────────────────────────
// Font Google
// ──────────────────────────────────────────────────────────
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
})

// ──────────────────────────────────────────────────────────
// Metadata PWA
// ──────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: 'Rugby Manager Pro',
  description: 'Gestionale per squadre di rugby — presenze, convocazioni, statistiche',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Rugby Pro',
    startupImage: '/icons/apple-splash-1125-2436.png',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0A3D2E',
}

// ──────────────────────────────────────────────────────────
// Layout Root
// ──────────────────────────────────────────────────────────
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${playfair.variable} ${sourceSans.variable}`}>
      <head>
        {/* PWA iOS */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body className="font-body bg-background text-verde-600 antialiased">
        <AuthProvider>
          {children}
          {/* Toast globale */}
          <Toaster
            position="top-center"
            toastOptions={{
              classNames: {
                toast: 'font-body text-sm',
                success: '!bg-verde-600 !text-white !border-verde-700',
                error: '!bg-red-700 !text-white',
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  )
}
