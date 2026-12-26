/** Contact details, prices and answers. Change them here and every page follows. */
export const EMAIL = 'buildwithvixa@gmail.com';
export const WHATSAPP = '60137072464';
export const WHATSAPP_SHOWN = '+60 13-707 2464';
export const waHref = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hi Vixa, I would like to talk about a project.')}`;
export const DESCRIPTION = 'Vixa is a studio that makes websites, films, AI tools, games and sound. Fixed prices, live in 7 to 45 days, and you own everything.';

export const REASONS = ['A website', 'An online shop', 'A film or animation', 'Music or sound', 'An AI assistant', 'An app or a game', 'Orders, stock or sales system', 'Something else'];
export const SERVICES = [
  { name: 'Websites', line: 'Custom websites and online shops, built to load fast and get found on Google.' },
  { name: 'Films and animation', line: 'Reels, launch films and animated videos, written and cut in house.' },
  { name: 'Music and sound', line: 'Sound design, music and voice for films, games and apps.' },
  { name: 'AI and systems', line: 'Assistants, automations, and order, stock and sales systems on a server you own.' },
  { name: 'Apps and games', line: 'Desktop apps, browser games and 3D worlds.' },
];
export const STEPS = [
  { title: 'Call', text: 'We learn what you do and who it’s for, then send a fixed price.', when: 'Day 1' },
  { title: 'Plan and design', text: 'You get the plan and the first screens, and mark them up as much as you like.', when: 'First week' },
  { title: 'Build', text: 'You follow along on a live preview link, with your rounds of changes.', when: 'Until launch' },
  { title: 'Launch', text: 'Google setup is done, edit hours are included, and it’s all yours.', when: '7 to 45 days' },
];
/** Leave price empty to show “Ask for a quote”. */
export const PLANS = [
  { name: 'Starter', price: '', who: 'One page to get you online', points: ['1 page', '1 round of changes', 'Google setup', 'You own the site'], reason: 'A website' },
  { name: 'Business', price: '', who: 'A full site for a growing business', points: ['Up to 6 pages', '2 rounds of changes', 'Edit hours included', 'SEO plan to rank'], reason: 'A website' },
  { name: 'Shop', price: '', who: 'A site that sells online', points: ['Up to 10 pages and a shop', '3 rounds of changes', 'Edit hours included', 'Live in up to 45 days'], reason: 'An online shop' },
];
export const PLAN_NOTE = 'Prices are fixed, with no SST added. Films, sound, AI, apps and games are quoted after a short call.';
export const FAQ = [
  { q: 'Is the price fixed?', a: 'Yes. You agree to it before we start, and no SST is added.' },
  { q: 'How long does it take?', a: '7 to 45 days, depending on the package.' },
  { q: 'Who owns the website?', a: 'You do.' },
  { q: 'What if I want changes?', a: 'You get 1 to 3 rounds while we build, depending on the package.' },
  { q: 'And after launch?', a: 'Business and Shop come with edit hours.' },
  { q: 'Will anyone find it?', a: 'Google setup is included, and Business comes with an SEO plan to rank.' },
];
