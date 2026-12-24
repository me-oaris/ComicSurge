import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "ComicSurge - Discover Your Next Favorite Comic",
    template: "%s | ComicSurge",
  },
  description:
    "Discover amazing manga, manhwa, and manhua tailored to your taste. Instant hybrid semantic search, similar title matching, mood blending, and personal reading lists.",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
    shortcut: "/favicon.png",
  },
  keywords: [
    "comics",
    "manga",
    "manhwa",
    "manhua",
    "comic recommendations",
    "manga discovery",
    "semantic search",
    "similar manga",
  ],
  authors: [{ name: "ComicSurge Team" }],
  creator: "ComicSurge",
  publisher: "ComicSurge",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://comicsurge.app"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://comicsurge.app",
    title: "ComicSurge - Discover Your Next Favorite Comic",
    description:
      "Instant semantic manga, manhwa, and manhua discovery powered by hybrid AI search.",
    siteName: "ComicSurge",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "ComicSurge - Comic Discovery Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ComicSurge - Discover Your Next Favorite Comic",
    description:
      "Instant semantic manga, manhwa, and manhua discovery powered by hybrid AI search.",
    images: ["/og-image.jpg"],
    creator: "@comicsurge",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('comicsurge-theme');
    var isDark = saved ? saved === 'dark' : true;
    document.documentElement.classList.toggle('dark', isDark);

    var params = new URLSearchParams(window.location.search);
    var hasUrlIntent = params.has('q') || params.has('mode') || params.has('title') || params.has('id');
    var onboarded = localStorage.getItem('comicsurge-onboarded-v5');
    if (!onboarded && !hasUrlIntent) {
      document.documentElement.classList.add('cs-onboarding-pending');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${inter.className} min-h-screen`}>{children}</body>
    </html>
  );
}
