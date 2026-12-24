import type { Metadata, Viewport } from 'next';
import { buildLocalFontFaceCss } from '@/lib/fonts';
import '@/styles/posterlab.css';

export const metadata: Metadata = {
  title: 'PosterLab — Design is a playground.',
  description:
    'Explore typography, colour, shapes and grids through sixteen interactive posters. Local-first graphic design playground built with Fabric.js.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const LOCAL_FONT_CSS = buildLocalFontFaceCss();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: LOCAL_FONT_CSS }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
