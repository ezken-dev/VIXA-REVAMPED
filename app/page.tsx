'use client';

import React, {useState, useCallback} from 'react';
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

  // Every "Initiate Project" button now leads to the contact channel
  // (email or WhatsApp) at the end of the story.
  const handleOpenContact = () => {
    track('start_project', {location: 'button'});
    scrollToChannel('contact');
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
