'use client';

import React, { Suspense } from 'react';
import { ColourInspector, ColourSignatureControl } from '@/components/ColourInspector';
import { StudioWorkspace } from '@/components/StudioWorkspace';

export default function ColourLessonPage() {
  return (
    <Suspense fallback={<div className="studio-shell" aria-busy="true" />}>
      <StudioWorkspace
        route="colour"
        renderSignatureControl={(doc) => <ColourSignatureControl doc={doc} />}
        renderInspectorControls={(doc) => <ColourInspector doc={doc} />}
      />
    </Suspense>
  );
}
