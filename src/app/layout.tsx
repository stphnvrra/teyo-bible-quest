import type { Metadata, Viewport } from 'next';
import { Nunito_Sans, Fredoka } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers/Providers';

const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  variable: '--font-nunito-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

const fredoka = Fredoka({
  subsets: ['latin'],
  variable: '--font-fredoka',
  display: 'swap',
  weight: ['500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'TEYO Bible Quest - Learn Scripture Through Play',
  description: 'A gamified Bible knowledge and Scripture learning web app for church youth. Play quizzes, match pairs, and grow in your understanding of God\'s Word.',
  keywords: ['bible', 'quiz', 'scripture', 'learning', 'game', 'trivia', 'christian', 'TEYO', 'youth ministry'],
  authors: [{ name: 'TEYO Bible Quest Team' }],
  creator: 'TEYO Bible Quest',
  publisher: 'TEYO Bible Quest',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    title: 'TEYO Bible Quest - Learn Scripture Through Play',
    description: 'A gamified Bible knowledge and Scripture learning web app for church youth.',
    siteName: 'TEYO Bible Quest',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TEYO Bible Quest - Learn Scripture Through Play',
    description: 'A gamified Bible knowledge and Scripture learning web app for church youth.',
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#FFD43B',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${nunitoSans.variable} ${fredoka.variable} antialiased`}>
      <body className="bg-background text-text-primary min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}