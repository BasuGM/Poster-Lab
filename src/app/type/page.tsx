'use client';

import React, { Suspense } from 'react';
import { StudioWorkspace } from '@/components/StudioWorkspace';

export default function TypeLessonPage() {
  return (
    <Suspense fallback={<div className="studio-shell" aria-busy="true" />}>
      <StudioWorkspace route="type" />
    </Suspense>
  );
}
