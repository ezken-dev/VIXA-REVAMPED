import { contact } from '@/lib/mail';
export const POST = (req: Request) => contact(req);
