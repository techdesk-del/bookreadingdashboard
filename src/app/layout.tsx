import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export const metadata: Metadata = {
  title: 'UrbanGaon — Book Reading Activity MIS Dashboard',
  description:
    'Real-time office book reading MIS dashboard backed by MongoDB with live sync, employee analytics, and Excel import/export.',
  icons: {
    icon: [
      { url: '/urbangaon-icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/urbangaon-icon.svg',
    apple: '/urbangaon-icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh overflow-x-hidden bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
