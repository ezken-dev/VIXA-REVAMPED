import type {Metadata} from 'next';
import ContactForm from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact Vixa — Get a fixed price for your project',
  description:
    'Tell us about your website, shop, video or AI project. Send a message from the site or chat with us on WhatsApp.',
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? {canonical: '/contact'} : undefined,
};

export default function ContactPage() {
  return <ContactForm />;
}
