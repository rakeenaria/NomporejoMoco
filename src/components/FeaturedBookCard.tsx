import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { BookCover } from './BookCover'
import { BookStatusBadge } from './StatusBadge'
import { useBookTransition } from '../context/BookTransitionContext'
import type { Book } from '../types/library'
import { getBookDetailPath } from '../utils/formatters'

const SPINE_BY_ID: Record<number, string> = {
  1: '#154D38',
  3: '#124645',
  4: '#3E6B4F',
  5: '#7A3E1D',
  7: '#0F5464',
  9: '#6E243B',
  10: '#0F696B',
  11: '#8A374C',
  12: '#1E408A',
  16: '#0B3278',
  18: '#155B54',
  25: '#753D1A',
  34: '#285943',
  36: '#1F7A5C',
}

const SPINE_BY_CATEGORY: Record<string, string> = {
  'Fabel & Satwa': '#8B4516',
  'Budaya & Nusantara': '#7C2D12',
  'Sains & Alam': '#13573A',
  'Keluarga & Keseharian': '#76235E',
  'Petualangan & Imajinasi': '#0B3278',
  'Edukasi & Karakter': '#0F5464',
  'Cerita Anak': '#1E408A',
}

const BOOK_DEPTH_PX = 18

interface FeaturedBookCardProps {
  book: Book
  interactive3D?: boolean
  className?: string
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void
}

export function FeaturedBookCard({
  book,
  interactive3D = true,
  className = '',
  onClick,
}: FeaturedBookCardProps) {
  const { startBookTransition } = useBookTransition()
  const coverRef = useRef<HTMLDivElement | null>(null)
  const [hovered, setHovered] = useState(false)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })

  const spineColor =
    SPINE_BY_ID[book.id] || SPINE_BY_CATEGORY[book.category] || '#001743'

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return
    }
    e.preventDefault()
    startBookTransition(
      book,
      coverRef.current,
      interactive3D && hovered ? { x: tilt.rx, y: tilt.ry } : { x: 0, y: 0 }
    )
  }

  // Hover tilt is for mouse only: on touch screens a tap would leave the book stuck lifted.
  const handlePointerEnter = (e: PointerEvent<HTMLAnchorElement>) => {
    if (!interactive3D || e.pointerType !== 'mouse') return
    setHovered(true)
    setTilt({ rx: 4, ry: -14, gx: 35, gy: 30 })
  }

  const handlePointerMove = (e: PointerEvent<HTMLAnchorElement>) => {
    if (!interactive3D || e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height

    const ry = -10 + (px - 0.5) * 30
    const rx = (0.5 - py) * 16

    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
    })
  }

  const handlePointerLeave = () => {
    if (!interactive3D) return
    setHovered(false)
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })
  }

  return (
    <Link
      to={getBookDetailPath(book)}
      draggable={false}
      onClick={handleLinkClick}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`group relative z-0 hover:z-20 flex flex-col focus:outline-none ${className}`}
    >
      {interactive3D ? (
        /* 3D Book Stage — flat at rest, extrudes physical book thickness on hover */
        <div ref={coverRef} className="relative w-full" style={{ perspective: '1050px' }}>
          {/* Soft floor/depth shadow that deepens as the book lifts */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 -bottom-2.5 h-6 rounded-full bg-[#001743]/30 blur-md transition-all duration-300 ease-out"
            style={{
              opacity: hovered ? 0.72 : 0.45,
              transform: hovered
                ? 'translateY(11px) scale(0.94)'
                : 'translateY(1px) scale(0.98)',
            }}
          />

          {/* 3D Book Pivot with real extruded side/page planes */}
          <div
            className="relative aspect-[3/4] w-full"
            style={{
              transformStyle: 'preserve-3d',
              transform: hovered
                ? `translateY(-10px) translateZ(26px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(1.035)`
                : 'translateY(0px) translateZ(0px) rotateX(0deg) rotateY(0deg) scale(1)',
              transition: hovered
                ? 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)'
                : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              willChange: 'transform',
            }}
          >
            {/* Back cover base plane */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-r-xl rounded-l-[4px]"
              style={{
                backgroundColor: spineColor,
                transform: `translateZ(-${BOOK_DEPTH_PX}px)`,
                boxShadow: hovered
                  ? '0 28px 44px -8px rgba(0, 23, 67, 0.42), 0 12px 22px -6px rgba(0, 119, 215, 0.22)'
                  : '0 14px 28px -6px rgba(0, 23, 67, 0.24), 0 6px 14px -4px rgba(0, 23, 67, 0.14)',
                transition: 'box-shadow 300ms ease-out',
              }}
            />

            {/* Left Spine Thickness Plane */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 origin-left rounded-l-[2px]"
              style={{
                width: `${BOOK_DEPTH_PX}px`,
                transform: 'rotateY(90deg)',
                background: `linear-gradient(90deg, rgba(0,0,0,0.34) 0%, rgba(255,255,255,0.16) 45%, rgba(0,0,0,0.28) 100%), ${spineColor}`,
              }}
            />

            {/* Right Fore-Edge Pages Thickness Plane */}
            <div
              aria-hidden="true"
              className="hero-book-pages-y pointer-events-none absolute inset-y-[3px] right-[2px] origin-right"
              style={{
                width: `${BOOK_DEPTH_PX - 2}px`,
                transform: 'rotateY(-90deg)',
              }}
            />

            {/* Top Pages Thickness Plane */}
            <div
              aria-hidden="true"
              className="hero-book-pages-x pointer-events-none absolute inset-x-[3px] top-[2px] origin-top"
              style={{
                height: `${BOOK_DEPTH_PX - 2}px`,
                transform: 'rotateX(-90deg)',
              }}
            />

            {/* Bottom Pages Thickness Plane */}
            <div
              aria-hidden="true"
              className="hero-book-pages-x pointer-events-none absolute inset-x-[3px] bottom-[2px] origin-bottom"
              style={{
                height: `${BOOK_DEPTH_PX - 2}px`,
                transform: 'rotateX(90deg)',
              }}
            />

            {/* Front Cover */}
            <div className="relative h-full w-full overflow-hidden rounded-r-xl rounded-l-[4px] bg-slate-200 ring-1 ring-slate-900/12">
              <BookCover
                book={book}
                className="h-full w-full !rounded-none !shadow-none"
              />
              <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/28 via-black/8 to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 left-[9px] w-px bg-black/20" />
              <div className="pointer-events-none absolute inset-y-0 left-[10px] w-px bg-white/30" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-gradient-to-l from-white/45 via-amber-50/25 to-transparent" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300 mix-blend-screen"
                style={{
                  opacity: hovered ? 1 : 0,
                  background: `radial-gradient(circle at ${tilt.gx.toFixed(1)}% ${tilt.gy.toFixed(1)}%, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.08) 28%, transparent 62%)`,
                }}
              />
              <div className="pointer-events-none absolute inset-0 rounded-r-xl rounded-l-[4px] ring-1 ring-inset ring-white/20" />
            </div>
          </div>
        </div>
      ) : (
        /* Flat Catalog Variant — identical book appearance, without 3D hover lift/tilt */
        <div ref={coverRef} className="relative w-full">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 -bottom-2 h-6 rounded-full bg-[#001743]/28 blur-md transition-opacity duration-200 group-hover:opacity-85 opacity-55"
          />
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-r-xl rounded-l-[4px] bg-slate-200 shadow-[0_14px_28px_-6px_rgba(0,23,67,0.22),0_6px_14px_-4px_rgba(0,23,67,0.12)] ring-1 ring-slate-900/12 transition-shadow duration-200 group-hover:shadow-[0_18px_32px_-8px_rgba(0,23,67,0.34),0_8px_16px_-6px_rgba(0,23,67,0.18)] group-hover:ring-[#0077D7]/35">
            <BookCover
              book={book}
              className="h-full w-full !rounded-none !shadow-none"
            />
            <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/28 via-black/8 to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 left-[9px] w-px bg-black/20" />
            <div className="pointer-events-none absolute inset-y-0 left-[10px] w-px bg-white/30" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-gradient-to-l from-white/45 via-amber-50/25 to-transparent" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-slate-950/0 transition-colors duration-200 group-hover:bg-slate-950/22"
            />
            <div className="pointer-events-none absolute inset-0 rounded-r-xl rounded-l-[4px] ring-1 ring-inset ring-white/20" />
          </div>
        </div>
      )}

      {/* Ordered Details Underneath: Line 1 Judul, Line 2 Genre (kiri) + Status (kanan) */}
      <div className="mt-3.5 flex flex-1 flex-col">
        <h3 className="font-display text-sm sm:text-[15px] font-semibold leading-snug text-[#001743] line-clamp-2 group-hover:text-[#0077D7] transition-colors">
          {book.title}
        </h3>
        <div className="mt-auto pt-2 flex w-full items-center justify-between gap-2">
          <p className="min-w-0 truncate text-xs font-medium text-slate-500">
            {book.category}
          </p>
          <div className="shrink-0">
            <BookStatusBadge status={book.status} />
          </div>
        </div>
      </div>
    </Link>
  )
}
