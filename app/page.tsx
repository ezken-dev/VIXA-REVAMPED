'use client';

import React, {useState, useCallback} from 'react';
import {useRouter} from 'next/navigation';
import Navbar, {type NavSectionKey} from '@/components/Navbar';
import Hero from '@/components/Hero';
import FloatingContact from '@/components/FloatingContact';
import {scrollToChannel, scrollToStory, smoothScrollToY} from '@/lib/story';
import {track} from '@/lib/track';

/** Story progress targets for the chapters that live in the meadow film. */
const STORY_TARGETS: Partial<Record<NavSectionKey, number>> = {
  Works: 0.62,
  'AI Solutions': 0.39,
  Philosophy: 0.49,
};

export default function HomePage() {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState<NavSectionKey | null>(null);
  const [isNightMode, setIsNightMode] = useState<boolean>(false);

  const handlePhaseChange = useCallback(
    (phase: NavSectionKey | null, isNight: boolean) => {
      setActiveNav(phase);
      setIsNightMode(isNight);
    },
    []
  );

  const handleSelectNav = (item: NavSectionKey) => {
    if (item === 'Services') return scrollToChannel('services');
    if (item === 'Pricing') {
      track('view_pricing', {location: 'navbar'});
      return scrollToChannel('pricing');
    }
    const target = STORY_TARGETS[item];
    if (target !== undefined) scrollToStory(target);
  };

  // "Start your project" opens the contact page (form + WhatsApp)
  const handleOpenContact = () => {
    track('start_project', {location: 'button'});
    router.push('/contact');
  };

  return (
    <main className="relative w-full min-h-screen bg-[#05070e]">
      <Navbar
        activeNav={activeNav}
        isNightMode={isNightMode}
        onSelectNav={handleSelectNav}
        onScrollTop={() => smoothScrollToY(0)}
        onOpenBooking={handleOpenContact}
      />
      <Hero onPhaseChange={handlePhaseChange} onOpenBooking={handleOpenContact} />
      <FloatingContact />
    </main>
  );
}
