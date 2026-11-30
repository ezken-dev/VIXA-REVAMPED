import type {Metadata, Viewport} from 'next';
import Script from 'next/script';
import './globals.css';
import {PERF_BOOT_SCRIPT} from '@/lib/perf';
import {CONTACT_EMAIL, FAQ_ITEMS, SERVICES} from '@/lib/site-content';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const TITLE = 'Vixa — Websites, Video & AI for Growing Businesses';
const DESCRIPTION =
  'Custom websites, online shops, reels and AI assistants for restaurants, shops and growing businesses. Fixed prices, live in 7 to 45 days, and you own everything.';

// Fonts load from Google in the browser, not at build time. next/font's
// build-time download broke when Google started serving some font files
// from URLs without a file extension (deploys failed with "Cannot read
// properties of null (reading '1')").
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap';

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
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FONTS_URL} />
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
