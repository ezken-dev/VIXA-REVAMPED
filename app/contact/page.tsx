import type { Metadata } from 'next';
import Contact from '@/site/Contact';
export const metadata: Metadata = { title: 'Start a project with Vixa', description: 'Tell us your idea and get a fixed price. Write from this page or message us on WhatsApp.', alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: '/contact' } : undefined };
export default function Page() { return <Contact />; }
