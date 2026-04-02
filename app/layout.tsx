import type { Metadata, Viewport } from 'next';
import { Syne, DM_Sans } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ChatbotProvider } from '@/lib/chatbot-context';
import { WISAChatbot } from '@/components/chatbot/WISAChatbot';

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CrowdWise — AI Crowd Prediction for Tourist Places',
  description:
    'Know when to go. Avoid the crowds. Your intelligent travel companion for crowd predictions at tourist destinations worldwide.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'CrowdWise',
  },
};

export const viewport: Viewport = {
  themeColor: '#0A0F1E',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${syne.variable} ${dmSans.variable} font-body`}>
        <OfflineBanner />
        <ChatbotProvider>
          {children}
          <WISAChatbot />
        </ChatbotProvider>
        <Toaster />
      </body>
    </html>
  );
}
