'use client';

import React, {useEffect, useRef} from 'react';
import {MessageCircle, Mail} from 'lucide-react';
import {
  CHANNELS,
  CHANNEL_STARTS,
  CRT_LOCK_S,
  STORY_SCROLL_VH,
  scrollToChannel,
  viewportH,
} from '@/lib/story';
import {WHATSAPP_NUMBER, whatsappHref} from '@/lib/site-content';
import {track} from '@/lib/track';

const CONTACT_START = CHANNEL_STARTS[CHANNELS.findIndex((c) => c.id === 'contact')];

/**
 * Always-there contact button (bottom right). Opens WhatsApp when a number is
 * set in lib/site-content.ts, otherwise jumps to the contact screen.
 *
 * It steps aside where it would cover something: the studio caption card
 * (which sits at the bottom of the screen) and the contact screen itself.
 * Visibility is toggled with a class from a passive scroll listener, so it
 * costs nothing per frame.
 */
export default function FloatingContact() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let visible = false;
    let ticking = false;
    const milestones = [0.25, 0.5, 0.75, 1];
    const sent = new Set<number>();

    const update = () => {
      ticking = false;
      const el = ref.current;
      if (!el) return;
      const vh = viewportH();
      const y = window.scrollY;
      const s = y / Math.max(1, STORY_SCROLL_VH * vh);
      const t = y / Math.max(1, vh) - CRT_LOCK_S * STORY_SCROLL_VH;

      const overStudioCaption = s > 0.185 && s < 0.35;
      const onContactScreen = t > CONTACT_START - 0.15;
      // On phones the channel screen has its own progress strip at the
      // bottom; the button would sit on top of it.
      const inChannelsOnPhone = window.innerWidth < 640 && t > -0.3;
      const show =
        s > 0.02 && !overStudioCaption && !onContactScreen && !inChannelsOnPhone;
      if (show !== visible) {
        visible = show;
        el.dataset.show = String(show);
        el.setAttribute('aria-hidden', String(!show));
        el.querySelector('a,button')?.setAttribute('tabindex', show ? '0' : '-1');
      }

      // How far visitors get through the story (sent once per visit)
      for (const m of milestones) {
        if (!sent.has(m) && Math.min(1, s) >= m) {
          sent.add(m);
          track('story_progress', {percent: Math.round(m * 100)});
        }
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const hasWhatsApp = !!WHATSAPP_NUMBER;
  const baseClass =
    'group inline-flex items-center gap-2.5 h-14 pl-4 pr-5 rounded-full text-sm font-semibold shadow-[0_12px_32px_-8px_rgba(0,0,0,0.6)] active:scale-[0.97] transition-transform duration-150';

  return (
    <div
      ref={ref}
      data-show="false"
      aria-hidden="true"
      className="floating-contact fixed z-[60] right-4 sm:right-6"
      style={{bottom: 'max(1rem, env(safe-area-inset-bottom))'}}
    >
      {hasWhatsApp ? (
        <a
          href={whatsappHref()}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          onClick={() => track('contact_click', {method: 'whatsapp', location: 'floating'})}
          className={`${baseClass} bg-[#25d366] text-[#06210f] hover:bg-[#2ee072]`}
        >
          <MessageCircle className="w-5 h-5 stroke-[2.25]" aria-hidden="true" />
          <span>Chat on WhatsApp</span>
        </a>
      ) : (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            track('start_project', {location: 'floating'});
            scrollToChannel('contact');
          }}
          className={`${baseClass} bg-white text-[#15241b] hover:bg-[#f2f7f5] cursor-pointer`}
        >
          <Mail className="w-5 h-5 stroke-[2]" aria-hidden="true" />
          <span>Get a quote</span>
        </button>
      )}
    </div>
  );
}
