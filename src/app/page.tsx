import React from 'react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { HeroPlayground } from '@/components/HeroPlayground';
import { PresetGallery } from '@/components/PresetGallery';
import { StoryPanels } from '@/components/StoryPanels';

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <HeroPlayground />
        <StoryPanels />
        <PresetGallery />
      </main>
      <Footer />
    </>
  );
}
