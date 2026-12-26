/** Every work on the site. Films play from Rifat's portfolio, which already hosts the full versions. */
const FILMS = 'https://ezken.netlify.app/media/films/';
export type Kind = 'Websites' | 'Films' | 'AI' | 'Games and apps' | '3D and design';
export interface Work { id: string; title: string; kind: Kind; text: string; made: string; link?: string; film?: string; w: number; h: number }
const film = (id: string, title: string, text: string, w = 9, h = 16): Work => ({ id: `film-${id}`, title, kind: 'Films', text, made: 'Written, animated and scored for PROOF', film: `${FILMS}${id}-full.mp4`, w, h });

export const WORKS: Work[] = [
  { id: 'proof', title: 'PROOF', kind: 'Games and apps', text: 'A lecture app for Windows. It records the class, writes down every word and turns it into notes, quizzes and flash cards, all on the student’s own laptop.', made: 'Rust, Tauri, on-device AI', link: 'https://theproofapp.netlify.app', w: 16, h: 10 },
  film('dot', 'One little dot', 'How a small orange dot called ChuChu came to life, drawn in 2D.'),
  { id: 'ni-group-enterprise', title: 'N&I Group', kind: 'Websites', text: 'A full rebuild for a woven factory and trading company. Pages load in under a second, and inbound leads went up by 40%.', made: 'Full-stack website', link: 'https://niremastered.netlify.app', w: 4, h: 3 },
  { id: 'dead-frequency', title: 'Dead Frequency', kind: 'Games and apps', text: 'A survival horror shooter that runs in the browser. Vixa Games built it on an engine of about 18,000 lines, with 3D models and animation by Shanice Ann.', made: 'JavaScript, Three.js, Blender', link: 'https://gamejolt.com/games/dead-frequency/1120024', w: 16, h: 9 },
  film('hermann', 'Hermann', 'The true story of the man who worked out why everyone forgets.'),
  { id: 'clientops-desk', title: 'ClientOps Desk', kind: 'AI', text: 'An AI agent that reads one client message and writes the estimate, scope, contract, pitch deck and calendar, while protecting a 20% margin.', made: 'Tencent WorkBuddy, Node.js', w: 3, h: 2 },
  { id: 'royal-cafe-web-app', title: 'Royal Cafe', kind: 'Websites', text: 'A warm, elegant demo site for a cafe, with the menu up front.', made: 'Website demo', link: 'https://royalcafe-demo.netlify.app', w: 1302, h: 620 },
  film('scroll', 'Don’t scroll', 'Clay stop motion. ChuChu begs you to stay.'),
  { id: 'no-rush', title: 'No Rush', kind: 'Games and apps', text: 'A slow night drive through a Tokyo that only exists in code. Three cars, five skies, traffic, rain and online cruising. Still being built.', made: 'JavaScript, Three.js', w: 16, h: 9 },
  { id: 'animated-music-teaser', title: 'Animated music teaser', kind: 'Films', text: 'An animated teaser for a music release, with its own sound design.', made: 'Motion graphics, sound design', link: 'https://youtu.be/0tDPD6n9iyk', w: 16, h: 9 },
  { id: 'vixa-lead-finder', title: 'Vixa Lead Finder', kind: 'AI', text: 'Finds businesses anywhere in the world, scores their websites and collects their public contacts for the sales team.', made: 'Google Places API, Node.js', w: 2, h: 1 },
  film('linkedin', 'Meet PROOF', 'The whole app in 74 seconds, in one 3D room.', 4, 5),
  { id: 'yumzee-interface', title: 'Yumzee', kind: 'Websites', text: 'A loud, hungry demo site for a sauce brand.', made: 'Website demo', link: 'https://yumzee-demo.netlify.app', w: 1304, h: 590 },
  { id: 'the-hearth', title: 'The Hearth', kind: 'Games and apps', text: 'A multiplayer hangout on Roblox with a story to find and progress that saves.', made: 'Luau, Roblox Studio', link: 'https://www.roblox.com/games/127072693793890/The-Hearth-Highly-Rated', w: 454, h: 432 },
  film('town', 'In this town', 'A little 3D town with a test on Friday.'),
  { id: 'clubez-bot-v2', title: 'ClubEZ Bot', kind: 'AI', text: 'Runs a whole Discord community: AI moderation, levels, voice rooms, support tickets and an assistant that builds servers from plain English.', made: 'Discord.js, Gemini, SQLite', w: 1871, h: 853 },
  { id: 'fonity-studio-portal', title: 'Fonity Studio', kind: 'Websites', text: 'The home of Fonity, a game and web studio.', made: 'Website', link: 'https://fonity-dev.netlify.app', w: 1308, h: 618 },
  { id: 'blackhole-visualizer', title: 'Black hole', kind: 'Films', text: 'Light bending around a black hole, animated in Blender with custom sound.', made: 'Blender, sound design', link: 'https://youtu.be/Xy3KBysZO9M', w: 16, h: 9 },
  film('open', 'Don’t open', 'A horror short with real light on painted frames.'),
  { id: 'aura-ai-speech-coach', title: 'Aura', kind: 'AI', text: 'A speaking coach that listens live and helps with pace, filler words and confidence.', made: 'Gemini, Web Audio', link: 'https://aura-bd.netlify.app', w: 303, h: 656 },
  { id: 'fonity-gameshop', title: 'Fonity GameShop', kind: 'Websites', text: 'An online shop for players, quick to browse and quick to buy from.', made: 'Online shop', link: 'https://fonity-gameshop.netlify.app', w: 1321, h: 627 },
  { id: 'dragon-commission', title: 'Dragon', kind: '3D and design', text: 'A fantasy character made to order, with a custom rig.', made: 'Blender', w: 1, h: 1 },
  film('promo', 'The promo', 'Moving type, one joke every two seconds.', 16, 9),
  { id: 'vixa-ai-suite', title: 'Vixa AI Suite', kind: 'AI', text: 'A text humanizer, a study bot, an essay helper and an assistant that answers visitors day and night.', made: 'Gemini, RAG', w: 2, h: 1 },
  { id: 'knowproducts-lens', title: 'KnowProducts', kind: 'AI', text: 'Point your phone at a thing and find out what it is and where it may come from.', made: 'Gemini Vision, MediaPipe', link: 'https://knowproducts.netlify.app', w: 1170, h: 2532 },
  { id: 'ocean-sunset-render', title: 'Ocean sunset', kind: '3D and design', text: 'A quiet evening at sea, with light moving through the water.', made: 'Blender Cycles', w: 16, h: 9 },
  film('chuchu', 'ChuChuuuu!', 'An ink comic filmed in one uncut shot.'),
  { id: 'vixa-expense-tracker', title: 'Vixa Expense', kind: 'Websites', text: 'Shows where the money went this month, without a spreadsheet.', made: 'React web app', link: 'https://vixa-expense.netlify.app', w: 1306, h: 624 },
  { id: 'roblox-avatar-cgi', title: 'Avatar portrait', kind: '3D and design', text: 'A dramatic character portrait for a client, posed and lit in 3D.', made: 'Blender', w: 1, h: 1 },
  { id: 'earth-cinematic', title: 'Earth', kind: 'Films', text: 'Our planet at sunrise, with a realistic atmosphere.', made: 'Blender Cycles', link: 'https://youtu.be/SjQ-EHnew0E', w: 16, h: 9 },
  film('rifat', 'The wild Rifat', 'A wildlife documentary about our founder, in clay.'),
  { id: 'ezken-os', title: 'EzKen OS', kind: 'Websites', text: 'A small operating system that lives in a browser tab, with windows, tools and a pet that helps you focus.', made: 'Plain JavaScript', link: 'https://ezken-dev.github.io', w: 1866, h: 925 },
  { id: '3d-donut-render', title: 'Donut', kind: '3D and design', text: 'The famous first Blender donut, with every sprinkle in place.', made: 'Blender', w: 16, h: 9 },
  film('bangla', 'Rickshaw art', 'A Bangla reel painted like the back of a rickshaw.'),
  { id: 'python-security-auth', title: 'Python login', kind: 'Films', text: 'A video lesson on building a login system in Python.', made: 'Python, video lesson', link: 'https://youtu.be/46LQ54XqBgs', w: 16, h: 9 },
  { id: 'python-gui-notepad', title: 'Python notepad', kind: 'Films', text: 'A video lesson on building a desktop notepad in Python.', made: 'Python, video lesson', link: 'https://youtu.be/CdV_qLnVdvk', w: 16, h: 9 },
];
export const KINDS: Kind[] = ['Websites', 'Films', 'AI', 'Games and apps', '3D and design'];
export const thumb = (id: string) => `/work/${id}.webp`;
