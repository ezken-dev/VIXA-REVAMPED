import type {Metadata, Viewport} from 'next';
import Script from 'next/script';
import {
  Plus_Jakarta_Sans,
  Cormorant_Garamond,
  JetBrains_Mono,
} from 'next/font/google';
import './globals.css';
import {PERF_BOOT_SCRIPT} from '@/lib/perf';
import {CONTACT_EMAIL, FAQ_ITEMS, SERVICES} from '@/lib/site-content';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const TITLE = 'Vixa — Websites, Video & AI for Growing Businesses';
const DESCRIPTION =
  'Custom websites, online shops, reels and AI assistants for restaurants, shops and growing businesses. Fixed prices, live in 7 to 45 days, and you own everything.';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  ...(SITE_URL ? {metadataBase: new URL(SITE_URL)} : {}),
  title: TITLE,
  description: DESCRIPTION,
  alternates: SITE_URL ? {canonical: '/'} : undefined,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    siteName: 'Vixa',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#06090e',
};

// Structured data so Google can show the business, services and FAQ answers
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfessionalService',
      name: 'Vixa',
      description: DESCRIPTION,
      email: CONTACT_EMAIL,
      ...(SITE_URL ? {url: SITE_URL} : {}),
      makesOffer: SERVICES.map((sv) => ({
        '@type': 'Offer',
        itemOffered: {'@type': 'Service', name: sv.title, description: sv.line},
      })),
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ_ITEMS.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {'@type': 'Answer', text: f.answer},
      })),
    },
  ],
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${cormorant.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* Sets the device performance tier before first paint (lib/perf.ts) */}
        <script dangerouslySetInnerHTML={{__html: PERF_BOOT_SCRIPT}} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{__html: JSON.stringify(JSON_LD)}}
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[#06090e] text-white font-sans antialiased selection:bg-[#00d2ff]/30 selection:text-white overflow-x-hidden"
      >
        {children}
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
