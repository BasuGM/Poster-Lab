'use client';

import React, { Suspense } from 'react';
import { GridGuidesOverlay } from '@/components/GridGuidesOverlay';
import { GridInspector, GridSignatureControl } from '@/components/GridInspector';
import { StudioWorkspace } from '@/components/StudioWorkspace';

export default function GridLessonPage() {
  return (
    <Suspense fallback={<div className="studio-shell" aria-busy="true" />}>
      <StudioWorkspace
        route="grid"
        renderSignatureControl={(doc) => <GridSignatureControl doc={doc} />}
        renderInspectorControls={(doc) => <GridInspector doc={doc} />}
        renderStageOverlay={(doc, viewport) => (
          <GridGuidesOverlay doc={doc} viewport={viewport} />
        )}
      />
    </Suspense>
  );
}
