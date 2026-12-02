/**
 * Everything the CRT channels say lives here, so prices, numbers and copy
 * can change without touching the animation code.
 *
 * TODO before launch:
 *  - Each pricing plan's `price` (leave '' to show "Ask for a quote")
 *
 * Contact form (/contact): submissions go through Netlify Forms (form name
 * "contact", defined in public/__forms.html). Netlify emails each one to the
 * addresses set under Forms → Form notifications in the Netlify dashboard:
 * peacerifat2005@gmail.com and buildwithvixa@gmail.com.
 */

export const CONTACT_EMAIL = 'buildwithvixa@gmail.com';
export const WHATSAPP_NUMBER = '60137072464'; // +60 13-707 2464, digits only
export const WHATSAPP_DISPLAY = '+60 13-707 2464';
export const WHATSAPP_MESSAGE =
  'Hi Vixa, I would like to talk about a project.';

export function whatsappHref(): string {
  const text = encodeURIComponent(WHATSAPP_MESSAGE);
  return WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

/** Reasons offered in the contact form (also used for the email subject). */
export const CONTACT_REASONS = [
  'New website',
  'Online shop',
  'Video editing',
  'AI assistant or automation',
  'Data server or shop system',
  'Pricing question',
  'Something else',
] as const;

export function emailHref(subject = 'New project'): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

export interface ServiceItem {
  ch: string;
  title: string;
  line: string;
  points: string[];
  icon: 'web' | 'video' | 'ai' | 'server';
}

export const SERVICES: ServiceItem[] = [
  {
    ch: 'CH 01',
    title: 'Websites',
    line: 'Custom-designed sites and online shops, built to load fast and get found on Google.',
    points: ['UI/UX design, no templates', 'Shop, booking or menu built in', 'Google setup and SEO'],
    icon: 'web',
  },
  {
    ch: 'CH 02',
    title: 'Video editing',
    line: 'Reels, teasers and launch films cut for Instagram, TikTok and your website.',
    points: ['Short-form reels', 'Product and launch teasers', 'Captions and colour'],
    icon: 'video',
  },
  {
    ch: 'CH 03',
    title: 'AI integration',
    line: 'Assistants and automations that answer customers and take dull work off your team.',
    points: ['Website and chat assistants', 'Workflow automation', 'Reports from your own data'],
    icon: 'ai',
  },
  {
    ch: 'CH 04',
    title: 'Data servers & systems',
    line: 'Order, stock and sales systems for restaurants and shops, on a server you own.',
    points: ['Ordering and POS link', 'Stock and sales dashboard', 'Your data, backed up'],
    icon: 'server',
  },
];

export interface ProcessStep {
  n: string;
  title: string;
  body: string;
  when: string;
}

export const PROCESS_STEPS: ProcessStep[] = [
  {
    n: '01',
    title: 'Call',
    body: 'We learn what you sell and who buys it, then send a fixed price.',
    when: 'Day 1',
  },
  {
    n: '02',
    title: 'Plan & design',
    body: 'Sitemap, content and the first screens, for you to mark up.',
    when: 'First week',
  },
  {
    n: '03',
    title: 'Build',
    body: 'A live preview link as we build, with your rounds of changes.',
    when: 'Until launch',
  },
  {
    n: '04',
    title: 'Launch & hand-over',
    body: 'Google setup, edit hours included, and the site is yours.',
    when: '7 to 45 days',
  },
];

export interface PricingPlan {
  name: string;
  price: string; // e.g. 'RM 1,500' — leave '' to show "Ask for a quote"
  forWho: string;
  points: string[];
  featured?: boolean;
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    name: 'Starter',
    price: '',
    forWho: 'A one-page site to get you online',
    points: ['1 page', '1 round of changes', 'Google setup', 'You own the site'],
  },
  {
    name: 'Business',
    price: '',
    forWho: 'A full site for a growing business',
    points: ['Up to 6 pages', '2 rounds of changes', 'Edit hours included', 'SEO plan to rank'],
    featured: true,
  },
  {
    name: 'Shop',
    price: '',
    forWho: 'A site that sells online',
    points: ['Up to 10 pages plus a shop', '3 rounds of changes', 'Live in up to 45 days', 'Edit hours included'],
  },
];

export const PRICING_NOTE =
  'Fixed prices with no SST added. Video, AI and systems are quoted after a short call.';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {id: 'faq-1', question: 'Is the price fixed?', answer: 'Yes, with no SST added'},
  {id: 'faq-2', question: 'How many pages do I get?', answer: '1, up to 6, or up to 10 plus a shop'},
  {id: 'faq-3', question: 'How many rounds of changes?', answer: '1 to 3, by package'},
  {id: 'faq-4', question: 'When does it go live?', answer: '7 to 45 days, by package'},
  {id: 'faq-5', question: 'Who owns the website?', answer: 'You do'},
  {id: 'faq-6', question: 'What do changes after launch cost?', answer: 'Edit hours are included'},
  {id: 'faq-7', question: 'Will anyone find it?', answer: 'Google setup included, SEO plans to rank'},
];
