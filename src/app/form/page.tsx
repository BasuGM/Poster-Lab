'use client';

import React, { Suspense } from 'react';
import { FormGuidesOverlay } from '@/components/FormGuidesOverlay';
import { FormInspector, FormSignatureControl } from '@/components/FormInspector';
import { StudioWorkspace } from '@/components/StudioWorkspace';

export default function FormLessonPage() {
  return (
    <Suspense fallback={<div className="studio-shell" aria-busy="true" />}>
      <StudioWorkspace
        route="form"
        renderSignatureControl={(doc) => <FormSignatureControl doc={doc} />}
        renderInspectorControls={(doc) => <FormInspector doc={doc} />}
        renderStageOverlay={(doc, viewport) => (
          <FormGuidesOverlay doc={doc} viewport={viewport} />
        )}
      />
    </Suspense>
  );
}
