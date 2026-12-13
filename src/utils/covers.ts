// Local covers (/images/covers/book-<id>.<ext>) have resized WebP copies made by
// scripts/optimize_covers.py (320, 480 and 800px wide). Any other cover URL, such as a
// Supabase Storage upload or a form preview, is used as-is.
const LOCAL_COVER_PATTERN = /^\/images\/covers\/(book-\d+)\.(?:jpe?g|png|webp)$/i

/**
 * - `thumb`: tiny list/table thumbnails
 * - `card`: catalog, featured and related book grids (about 170–230px wide)
 * - `book3d`: the large 3D book on the hero and detail page (sharp on retina screens)
 */
export type CoverDisplay = 'thumb' | 'card' | 'book3d'

// Rendered width of a grid card: 2 columns on phones, 3–4 on tablets, at most ~230px.
const CARD_SIZES = '(min-width: 1024px) 230px, (min-width: 640px) 30vw, 48vw'

export interface CoverImageSources {
  src: string
  srcSet?: string
  sizes?: string
}

export function getOptimizedCoverSources(
  coverUrl: string,
  display: CoverDisplay
): CoverImageSources | null {
  const match = LOCAL_COVER_PATTERN.exec(coverUrl)
  if (!match) return null
  const variant = (width: number) => `/images/covers/webp/${match[1]}-${width}.webp`

  switch (display) {
    case 'thumb':
      return { src: variant(320) }
    case 'card':
      return {
        src: variant(480),
        srcSet: `${variant(320)} 320w, ${variant(480)} 480w`,
        sizes: CARD_SIZES,
      }
    case 'book3d':
      return { src: variant(800), srcSet: `${variant(320)} 1x, ${variant(800)} 2x` }
  }
}
