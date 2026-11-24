# Navigation design and attention hours

Three levels inspired by the owner's reference: dark service/attention strip, centered original YB Veltrix logo, and a white navigation row. The logo uses the existing reference asset without recoloring or redrawing it.

Hours explicitly supplied by the owner: Monday–Friday, 08:00–20:00, America/Santiago. The status means within/outside attention hours, not live online presence. It updates each minute after hydration. No phone or email was added.

Below the top of the page, the logo moves to the left of the compact navigation bar. Returning to the top centers it again. The homepage highlights the stack or portfolio links as the reader reaches them. On narrow screens the menu covers the viewport, supports Escape and keeps keyboard focus inside while open.

The globe lists Spanish, English and Brazilian Portuguese. The selected language persists in browser storage. Public copy is localized through `apps/web/lib/portfolio-translations.json`. The site's existing URLs use Spanish for server metadata and the locale selector updates the visible content in the browser. Original PDFs, screenshots and visitor messages are preserved.

Validated with TypeScript, seven timezone/boundary checks, and desktop/mobile browser inspection.
