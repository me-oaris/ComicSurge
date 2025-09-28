import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ 
  subsets: ["latin"],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: "ComicSurge - Discover Your Next Favorite Comic",
    template: "%s | ComicSurge"
  },
  description: "Discover amazing comics tailored to your preferences. Get personalized comic recommendations based on your interests, genres, and reading style. Find your next favorite series today!",
  icons: {
    icon: '/favicon.png',
    apple: '/favicon.png',
    shortcut: '/favicon.png'
  },
  keywords: [
    "comics",
    "manga",
    "graphic novels",
    "comic recommendations",
    "personalized suggestions",
    "comic discovery",
    "reading recommendations",
    "comic search"
  ],
  authors: [{ name: "ComicSurge Team" }],
  creator: "ComicSurge",
  publisher: "ComicSurge",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://comicsurge.app'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://comicsurge.app',
    title: 'ComicSurge - Discover Your Next Favorite Comic',
    description: 'Discover amazing comics tailored to your preferences. Get personalized comic recommendations based on your interests, genres, and reading style.',
    siteName: 'ComicSurge',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'ComicSurge - Comic Disocovery Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ComicSurge - Discover Your Next Favorite Comic',
    description: 'Discover amazing comics tailored to your preferences. Get personalized comic recommendations based on your interests, genres, and reading style.',
    images: ['/og-image.jpg'],
    creator: '@comicsurge',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={`${inter.className} antialiased`}>
        {children}
      </body>
    </html>
  );
}