import { useState } from 'react'
import { BookOpen, Compass, Feather, Heart, Leaf, Sparkles, Star } from 'lucide-react'
import type { Book } from '../types/library'
import { getOptimizedCoverSources, type CoverDisplay } from '../utils/covers'

interface CoverImageProps {
  coverUrl: string
  alt: string
  display: CoverDisplay
  className?: string
  loading?: 'lazy' | 'eager'
  draggable?: boolean
  /** Called when not even the original file can be loaded. */
  onFail?: () => void
}

/**
 * Cover <img> that serves the small WebP copy of a local cover and falls back to the
 * original file if that copy is missing (e.g. a new cover the script hasn't processed yet).
 */
export function CoverImage({ coverUrl, alt, display, onFail, ...imgProps }: CoverImageProps) {
  const [optimizedFailedFor, setOptimizedFailedFor] = useState<string | null>(null)
  const optimized =
    optimizedFailedFor === coverUrl ? null : getOptimizedCoverSources(coverUrl, display)

  return (
    <img
      {...imgProps}
      src={optimized?.src ?? coverUrl}
      srcSet={optimized?.srcSet}
      sizes={optimized?.sizes}
      alt={alt}
      onError={() => (optimized ? setOptimizedFailedFor(coverUrl) : onFail?.())}
    />
  )
}

const DISPLAY_BY_SIZE: Record<NonNullable<BookCoverProps['size']>, CoverDisplay> = {
  sm: 'thumb',
  md: 'card',
  lg: 'book3d',
}

interface BookCoverProps {
  book: Pick<Book, 'id' | 'title' | 'category' | 'inventory_no' | 'cover_url' | 'shelf_code'>
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const CATEGORY_THEMES: Record<
  string,
  { bg: string; accent: string; badgeBg: string; border: string }
> = {
  'Fabel & Satwa': {
    bg: 'from-[#9A4A17] via-[#B85E1E] to-[#78350F]',
    accent: 'text-amber-200',
    badgeBg: 'bg-amber-950/40 text-amber-100',
    border: 'border-amber-300/35',
  },
  'Budaya & Nusantara': {
    bg: 'from-[#7C2D12] via-[#991B1B] to-[#581C1C]',
    accent: 'text-orange-200',
    badgeBg: 'bg-red-950/45 text-orange-100',
    border: 'border-orange-300/35',
  },
  'Sains & Alam': {
    bg: 'from-[#0F5132] via-[#146C43] to-[#0A3622]',
    accent: 'text-emerald-200',
    badgeBg: 'bg-emerald-950/45 text-emerald-100',
    border: 'border-emerald-300/35',
  },
  'Keluarga & Keseharian': {
    bg: 'from-[#6B2158] via-[#88286B] to-[#4A153B]',
    accent: 'text-pink-200',
    badgeBg: 'bg-fuchsia-950/45 text-pink-100',
    border: 'border-pink-300/35',
  },
  'Petualangan & Imajinasi': {
    bg: 'from-[#001743] via-[#0B3278] to-[#001030]',
    accent: 'text-sky-200',
    badgeBg: 'bg-sky-950/50 text-sky-100',
    border: 'border-sky-300/35',
  },
  'Edukasi & Karakter': {
    bg: 'from-[#0F4C5C] via-[#136F82] to-[#0B3946]',
    accent: 'text-cyan-200',
    badgeBg: 'bg-cyan-950/45 text-cyan-100',
    border: 'border-cyan-300/35',
  },
  'Cerita Anak': {
    bg: 'from-[#1E3A8A] via-[#0063B2] to-[#002D62]',
    accent: 'text-blue-200',
    badgeBg: 'bg-blue-950/45 text-blue-100',
    border: 'border-blue-300/35',
  },
}

function CategoryIcon({ category, className }: { category: string; className?: string }) {
  switch (category) {
    case 'Fabel & Satwa':
      return <Feather className={className} />
    case 'Budaya & Nusantara':
      return <Sparkles className={className} />
    case 'Sains & Alam':
      return <Leaf className={className} />
    case 'Keluarga & Keseharian':
      return <Heart className={className} />
    case 'Petualangan & Imajinasi':
      return <Compass className={className} />
    case 'Edukasi & Karakter':
      return <Star className={className} />
    default:
      return <BookOpen className={className} />
  }
}

export function BookCover({ book, size = 'md', className = '' }: BookCoverProps) {
  const [imgError, setImgError] = useState(false)
  const theme = CATEGORY_THEMES[book.category] || CATEGORY_THEMES['Cerita Anak']

  if (book.cover_url && !imgError) {
    return (
      <div className={`relative overflow-hidden rounded-lg bg-slate-200 shadow-sm ${className}`}>
        <CoverImage
          coverUrl={book.cover_url}
          alt={book.title}
          display={DISPLAY_BY_SIZE[size]}
          loading="lazy"
          onFail={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/25 via-white/10 to-transparent" />
      </div>
    )
  }

  // Mini thumbnail mode for dense tables
  if (size === 'sm') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded bg-gradient-to-br ${theme.bg} text-white shadow-xs select-none ${className}`}
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-black/30" />
        <CategoryIcon category={book.category} className={`h-4 w-4 pl-0.5 ${theme.accent}`} />
      </div>
    )
  }

  const isLarge = size === 'lg'

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-lg bg-gradient-to-br ${theme.bg} text-white shadow-sm select-none ${
        isLarge ? 'p-6 pl-8' : 'p-3.5 pl-5'
      } ${className}`}
    >
      {/* Realistic book spine */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/35 via-white/15 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-2.5 w-px bg-black/20" />

      {/* Subtle geometric watermark */}
      <div
        className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full border-2 border-white/10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-2 -bottom-2 h-16 w-16 rounded-full bg-white/5"
        aria-hidden="true"
      />

      {/* Top row: Category pill */}
      <div className="relative z-10 flex items-center justify-between gap-1.5 min-w-0">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-wide uppercase max-w-full ${theme.badgeBg}`}
        >
          <CategoryIcon category={book.category} className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{book.category}</span>
        </span>
        {isLarge && (
          <span className="text-xs font-mono text-white/75 shrink-0">{book.shelf_code}</span>
        )}
      </div>

      {/* Center: Display Title */}
      <div className="relative z-10 my-auto py-2">
        <div className={`border-l-2 pl-2.5 ${theme.border}`}>
          <h4
            className={`font-display font-semibold tracking-tight text-white ${
              isLarge
                ? 'text-2xl sm:text-3xl leading-snug line-clamp-5'
                : 'text-sm leading-snug line-clamp-4'
            }`}
          >
            {book.title}
          </h4>
        </div>
      </div>

      {/* Bottom: Clean single-line imprint */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/15 pt-2 text-[9px] text-white/75 whitespace-nowrap">
        <span className="font-medium tracking-wider uppercase truncate">
          {isLarge ? 'Perpusnas RI' : book.shelf_code}
        </span>
        <span className="font-mono shrink-0">
          {isLarge ? book.inventory_no : `#${String(book.id).padStart(4, '0')}`}
        </span>
      </div>
    </div>
  )
}
