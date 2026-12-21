import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Treininho — Planos de Treino TAF, Saúde & Nutrição Adaptada',
  description:
    'Planejador Local-First de treinos para TAF policial (PF, PRF, PM, PC) e saúde (Força, Emagrecimento, VO2 Máx) com sugestão alimentar zero-alérgeno, Excel (.xlsx) e Dossiê A4.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#090d16',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-100">
        {children}
      </body>
    </html>
  );
}
