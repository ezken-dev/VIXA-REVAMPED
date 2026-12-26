import '@fontsource-variable/host-grotesk/index.css';
import '@fontsource-variable/newsreader/standard-italic.css';
import './globals.css';
import './momo.css';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { DESCRIPTION, EMAIL, FAQ, SERVICES } from '@/lib/content';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL, GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const TITLE = 'Vixa: websites, films, AI, games and sound';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL || 'https://vixa.pro'), title: TITLE, description: DESCRIPTION,
  alternates: SITE_URL ? { canonical: '/' } : undefined,
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', siteName: 'Vixa' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#17161a' };

// So Google can show the business, services and answers
const JSON_LD = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'ProfessionalService', name: 'Vixa', description: DESCRIPTION, email: EMAIL, url: SITE_URL || 'https://vixa.pro', makesOffer: SERVICES.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, description: s.line } })) },
  { '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><noscript><style dangerouslySetInnerHTML={{ __html: 'body{position:static!important;overflow:auto!important}.site>canvas,.load,.nest,.hey,.way,.cue,.up,.dock,.shut,.disc{display:none!important}.site main>section,.say{position:static!important;visibility:visible!important;clip-path:none!important;transform:none!important;padding:6vh 6vw;width:auto!important}.say *,.nav,.card,[data-in]{opacity:1!important;transform:none!important}.say .title{color:inherit!important}.plain{display:grid!important;gap:24px}.tide{display:none}.wide{opacity:1!important}.flow{--p:1}' }} /></noscript>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} /></head>
      <body>{children}
        {GA_ID && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" /><Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}</Script></>}
      </body>
    </html>
  );
}
