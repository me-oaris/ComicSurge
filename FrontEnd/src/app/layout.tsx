import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";

const SITE_URL = "https://comicsurge.netlify.app";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "ComicSurge",
  category: "Entertainment",
  title: {
    default: "ComicSurge — AI Manga, Manhwa & Manhua Recommendation Engine",
    template: "%s | ComicSurge",
  },
  description:
    "Discover your next favorite read across 115,000+ manga, manhwa, manhua, one-shots & light novels. Instant AI vibe search, Find Similar matching, Mix & Match mood blending, and a Beginner's Guide.",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
    shortcut: "/favicon.png",
  },
  manifest: "/manifest.webmanifest",
  keywords: [
    "ComicSurge",
    "manga recommendations",
    "manhwa recommendations",
    "manhua recommendations",
    "AI manga search",
    "find similar manga",
    "manga recommendation engine",
    "manhwa finder",
    "webtoon recommendations",
    "semantic comic search",
    "manga vs manhwa vs manhua",
    "best beginner manga",
    "light novel recommendations",
  ],
  authors: [{ name: "ComicSurge Team" }],
  creator: "ComicSurge",
  publisher: "ComicSurge",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "2OkFKT_QvLvPwDsdIjH1E1VOhopFcvohdu__HgDtLAk",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "ComicSurge",
    title: "ComicSurge — AI Manga, Manhwa & Manhua Recommendation Engine",
    description:
      "Search 115,000+ manga, manhwa & manhua by vibe, match a favorite title, or blend multiple stories with instant AI discovery.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "ComicSurge — Discover 115,000+ Manga, Manhwa & Manhua with AI Search",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ComicSurge — AI Manga, Manhwa & Manhua Recommendation Engine",
    description:
      "Search 115,000+ manga, manhwa & manhua by vibe, match a favorite title, or blend multiple stories with instant AI discovery.",
    images: [
      {
        url: "/og-image.png",
        alt: "ComicSurge — Discover 115,000+ Manga, Manhwa & Manhua with AI Search",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "ComicSurge",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.png`,
      },
      description:
        "AI-powered recommendation and discovery engine for 115,000+ manga, manhwa, manhua, one-shots, and light novels.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "ComicSurge",
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "ComicSurge",
      url: SITE_URL,
      applicationCategory: "EntertainmentApplication",
      operatingSystem: "All",
      browserRequirements: "Requires JavaScript",
      image: `${SITE_URL}/og-image.png`,
      description:
        "Free hybrid semantic search and recommendation tool covering 115,213+ manga, manhwa, manhua, one-shots, and light novels.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Natural-language AI vibe search across 115,000+ titles",
        "Find Similar vector matching for any manga, manhwa, or manhua",
        "Mix & Match multi-title mood blending",
        "Beginner's Guide explaining Manga, Manhwa, Manhua & 14 genres",
        "Local reading list with JSON export and import",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "What is ComicSurge?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "ComicSurge is a free AI-powered recommendation engine for 115,000+ manga, manhwa, manhua, one-shots, and light novels. You can search by mood or plot vibe, match a favorite title, or blend multiple comics together.",
          },
        },
        {
          "@type": "Question",
          name: "What is the difference between Manga, Manhwa, and Manhua?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Manga are Japanese comics, typically black-and-white and read right to left. Manhwa are Korean comics, usually full-color vertical-scroll webtoons designed for phones. Manhua are Chinese comics, often full-color and known for martial arts, cultivation, and fantasy epics.",
          },
        },
        {
          "@type": "Question",
          name: "How do I find manga or manhwa similar to one I already love?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Use the Find Similar tab on ComicSurge to search for any title and get instant vector-matched recommendations, or combine multiple favorites in Mix & Match to blend their vibes.",
          },
        },
        {
          "@type": "Question",
          name: "Is ComicSurge free to use?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, ComicSurge is completely free and requires no account. Your reading list, favorites, and preferences are saved locally in your browser.",
          },
        },
      ],
    },
  ],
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
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className={`${inter.className} min-h-screen`}>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
