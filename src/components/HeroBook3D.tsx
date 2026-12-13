import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { BookCover, CoverImage } from './BookCover'
import type { Book } from '../types/library'

export interface BookVisualTheme {
  spineColor: string
  backColor: string
  accentColor: string
}

const BOOK_ID_THEMES: Record<number, BookVisualTheme> = {
  18: { spineColor: '#155B54', backColor: '#0D3E39', accentColor: '#FCD34D' },
  36: { spineColor: '#1F7A5C', backColor: '#13503C', accentColor: '#FDE68A' },
  9: { spineColor: '#6E243B', backColor: '#4A1627', accentColor: '#FDE68A' },
  11: { spineColor: '#8A374C', backColor: '#5C2332', accentColor: '#FDE68A' },
  34: { spineColor: '#285943', backColor: '#193C2D', accentColor: '#F9A8D4' },
  3: { spineColor: '#124645', backColor: '#0D3438', accentColor: '#FCD34D' },
  4: { spineColor: '#3E6B4F', backColor: '#2B4C38', accentColor: '#BBF7D0' },
  5: { spineColor: '#7A3E1D', backColor: '#562A13', accentColor: '#FDBA74' },
  10: { spineColor: '#0F696B', backColor: '#0A494B', accentColor: '#67E8F9' },
  25: { spineColor: '#753D1A', backColor: '#4F2810', accentColor: '#FDE68A' },
}

const CATEGORY_3D_THEMES: Record<string, BookVisualTheme> = {
  'Fabel & Satwa': { spineColor: '#8B4516', backColor: '#5C2C0C', accentColor: '#FDE68A' },
  'Budaya & Nusantara': { spineColor: '#7C2D12', backColor: '#4E1A0B', accentColor: '#FDBA74' },
  'Sains & Alam': { spineColor: '#13573A', backColor: '#0A3422', accentColor: '#6EE7B7' },
  'Keluarga & Keseharian': { spineColor: '#76235E', backColor: '#4A153B', accentColor: '#F9A8D4' },
  'Petualangan & Imajinasi': { spineColor: '#0B3278', backColor: '#001743', accentColor: '#7DD3FC' },
  'Edukasi & Karakter': { spineColor: '#0F5464', backColor: '#09343F', accentColor: '#67E8F9' },
  'Cerita Anak': { spineColor: '#1E408A', backColor: '#0F2557', accentColor: '#93C5FD' },
}

const FALLBACK_FEATURED_BOOKS: Book[] = [
  {
    id: 18,
    inventory_no: '0018/A-PN/2024',
    title: 'Ada Monster di Kolam',
    author: 'Jhony Syahputra',
    publisher: 'Badan Pengembangan dan Pembinaan Bahasa, Kemendikbudristek',
    published_year: 2022,
    category: 'Sains & Alam',
    box_group: 'Kardus 1–5',
    shelf_code: 'Rak A',
    quantity: 1,
    status: 'available',
    cover_url: '/images/covers/book-18.jpg',
    description:
      'Buku pengetahuan populer dan pengenalan alam sekitar untuk menumbuhkan rasa ingin tahu dan literasi sains sejak dini.',
    source: 'Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024',
  },
  {
    id: 36,
    inventory_no: '0036/A-PN/2024',
    title: 'Buah Untuk Ragaga',
    author: 'Irawati Subrata',
    publisher: 'Badan Pengembangan dan Pembinaan Bahasa, Kemendikbudristek',
    published_year: 2021,
    category: 'Sains & Alam',
    box_group: 'Kardus 1–5',
    shelf_code: 'Rak A',
    quantity: 1,
    status: 'available',
    cover_url: '/images/covers/book-36.jpg',
    description:
      'Buku pengetahuan populer dan pengenalan alam sekitar untuk menumbuhkan rasa ingin tahu dan literasi sains sejak dini.',
    source: 'Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024',
  },
  {
    id: 9,
    inventory_no: '0009/A-PN/2024',
    title: 'Si Anak Tengah',
    author: 'Ana Falesthein',
    publisher: 'Badan Pengembangan dan Pembinaan Bahasa, Kemendikbudristek',
    published_year: 2023,
    category: 'Keluarga & Keseharian',
    box_group: 'Kardus 1–5',
    shelf_code: 'Rak A',
    quantity: 1,
    status: 'available',
    cover_url: '/images/covers/book-9.jpg',
    description:
      'Cerita hangat seputar kehidupan keluarga, pertemanan, dan keseharian anak yang dekat dengan keseharian warga Desa Nomporejo.',
    source: 'Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024',
  },
  {
    id: 11,
    inventory_no: '0011/A-PN/2024',
    title: 'Anis Tidak Suka',
    author: 'Erna Fitrini',
    publisher: 'Badan Pengembangan dan Pembinaan Bahasa, Kemendikbudristek',
    published_year: 2022,
    category: 'Edukasi & Karakter',
    box_group: 'Kardus 1–5',
    shelf_code: 'Rak A',
    quantity: 1,
    status: 'available',
    cover_url: '/images/covers/book-11.jpg',
    description:
      'Bacaan edukatif penguatan literasi dasar, budi pekerti, dan pembentukan karakter positif anak.',
    source: 'Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024',
  },
  {
    id: 34,
    inventory_no: '0034/A-PN/2024',
    title: 'Nyanyian Keraduduk',
    author: 'Dwi Oktarina',
    publisher: 'Badan Pengembangan dan Pembinaan Bahasa, Kemendikbudristek',
    published_year: 2023,
    category: 'Budaya & Nusantara',
    box_group: 'Kardus 1–5',
    shelf_code: 'Rak A',
    quantity: 1,
    status: 'available',
    cover_url: '/images/covers/book-34.png',
    description:
      'Bacaan bertema kekayaan budaya, kearifan lokal, dan kisah Nusantara dari program Bahan Bacaan Bermutu Perpustakaan Nasional RI.',
    source: 'Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024',
  },
]

export function getBookTheme(book: Book): BookVisualTheme {
  return (
    BOOK_ID_THEMES[book.id] ||
    CATEGORY_3D_THEMES[book.category] ||
    CATEGORY_3D_THEMES['Cerita Anak']
  )
}

export const INITIAL_ROT_X = -8
export const INITIAL_ROT_Y = -28
const AUTO_ROTATE_DEG_PER_SEC = 26

interface Book3DModelProps {
  book: Book
  hasValidCover: boolean
  onCoverError?: () => void
  frontSheenRef?: RefObject<HTMLDivElement | null>
  eagerImage?: boolean
}

export function Book3DModel({
  book,
  hasValidCover,
  onCoverError,
  frontSheenRef,
  eagerImage = false,
}: Book3DModelProps) {
  const theme = getBookTheme(book)

  return (
    <>
      {/* 1. FRONT COVER (outer — glossy laminated finish) */}
      <div
        className="hero-book-face inset-0 overflow-hidden rounded-r-[12px] rounded-l-[3px]"
        style={{
          transform: 'translateZ(calc(var(--book-d) / 2))',
          backgroundColor: theme.spineColor,
        }}
      >
        {hasValidCover ? (
          <CoverImage
            coverUrl={book.cover_url!}
            alt={book.title}
            display="book3d"
            loading={eagerImage ? 'eager' : undefined}
            draggable={false}
            onFail={onCoverError}
            className="h-full w-full object-cover"
          />
        ) : (
          <BookCover
            book={book}
            size="lg"
            className="h-full w-full !rounded-none !shadow-none"
          />
        )}

        {/* Spine crease & subtle satin edge sheen */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/34 via-black/8 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-[10px] w-[1px] bg-black/26" />
        <div className="pointer-events-none absolute inset-y-0 left-[11px] w-[1px] bg-white/24" />

        {/* Soft top-left satin studio catchlight */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.03) 26%, transparent 50%, rgba(0,0,0,0.07) 100%)',
          }}
        />

        {/* Dynamic rotating satin reflection sweep */}
        {frontSheenRef && (
          <div
            ref={frontSheenRef}
            className="pointer-events-none absolute inset-0 mix-blend-screen"
          />
        )}

        {/* Subtle rim highlight */}
        <div className="pointer-events-none absolute inset-0 rounded-r-[12px] rounded-l-[3px] ring-1 ring-inset ring-white/20" />
      </div>

      {/* 1b. FRONT COVER INNER ENDPAPER */}
      <div
        className="hero-book-face inset-0 rounded-l-[12px] rounded-r-[3px] bg-[#ECE5D5]"
        style={{
          transform: 'translateZ(calc(var(--book-d) / 2 - 1.5px)) rotateY(180deg)',
        }}
      />

      {/* 2. BACK COVER (outer — clean matte finish, no sheen) */}
      <div
        className="hero-book-face inset-0 flex flex-col justify-end overflow-hidden rounded-l-[12px] rounded-r-[3px] p-6 text-white"
        style={{
          transform: 'rotateY(180deg) translateZ(calc(var(--book-d) / 2))',
          backgroundColor: theme.backColor,
        }}
      >
        {/* Mirror spine groove on local right edge */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-3.5 bg-gradient-to-l from-black/30 via-black/8 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-[10px] w-[1px] bg-black/22" />

        <div className="relative z-10 pr-2">
          <p className="text-[9.5px] leading-relaxed text-justify text-white/75">
            {book.description ||
              'Koleksi buku bacaan bermutu yang tersedia untuk dipinjam di Perpustakaan Desa Nomporejo.'}
          </p>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5 font-mono text-[9.5px] tracking-wide text-white/60">
            <span>{book.inventory_no}</span>
            <span>{book.published_year}</span>
          </div>
        </div>
      </div>

      {/* 2b. BACK COVER INNER ENDPAPER */}
      <div
        className="hero-book-face inset-0 rounded-r-[12px] rounded-l-[3px] bg-[#ECE5D5]"
        style={{
          transform: 'translateZ(calc(var(--book-d) / -2 + 1.5px))',
        }}
      />

      {/* 3. SPINE (LEFT FACE — subtle satin sheen + library barcode sticker on the side) */}
      <div
        className="hero-book-face top-0 flex flex-col items-center justify-between overflow-hidden rounded-[2px] py-3.5 text-white"
        style={{
          width: 'var(--book-d)',
          height: 'var(--book-h)',
          left: 'calc((var(--book-w) - var(--book-d)) / 2)',
          transform: 'rotateY(-90deg) translateZ(calc(var(--book-w) / 2))',
          background: `linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(255,255,255,0.04) 18%, rgba(255,255,255,0.16) 40%, rgba(255,255,255,0.06) 56%, transparent 78%, rgba(0,0,0,0.3) 100%), ${theme.spineColor}`,
        }}
      >
        <span
          className="font-mono text-[7px] sm:text-[8px] font-bold tracking-wider uppercase"
          style={{ color: theme.accentColor }}
        >
          NM
        </span>

        <span
          className="font-display text-[9px] sm:text-[10px] font-semibold tracking-wide text-white/95 truncate max-h-[175px] sm:max-h-[215px]"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          {book.title}
        </span>

        {/* Library Spine Barcode Sticker */}
        <div className="flex w-[14px] sm:w-[16px] flex-col items-center rounded-[2px] bg-[#FAF9F5] px-[2px] py-1.5 shadow-xs ring-1 ring-black/15">
          <div className="flex w-full flex-col gap-[1.5px]">
            {[2, 1, 2, 1, 1, 2, 1, 2, 1, 2, 1, 2].map((h, i) => (
              <span
                key={i}
                className="block w-full bg-slate-900"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
          <span
            className="mt-1 font-mono text-[6px] font-bold tracking-tight text-slate-800 leading-none"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {book.shelf_code.replace(' ', '')}
          </span>
        </div>
      </div>

      {/* 4. FORE-EDGE PAGES (RIGHT FACE, recessed under hardcover) */}
      <div
        className="hero-book-face hero-book-pages-y"
        style={{
          width: 'calc(var(--book-d) - 3px)',
          height: 'calc(var(--book-h) - 6px)',
          top: '3px',
          left: 'calc((var(--book-w) - (var(--book-d) - 3px)) / 2)',
          transform: 'rotateY(90deg) translateZ(calc(var(--book-w) / 2 - 3px))',
        }}
      />

      {/* 5. TOP PAGES EDGE */}
      <div
        className="hero-book-face hero-book-pages-x"
        style={{
          width: 'calc(var(--book-w) - 4px)',
          height: 'calc(var(--book-d) - 3px)',
          left: '1px',
          top: 'calc((var(--book-h) - (var(--book-d) - 3px)) / 2)',
          transform: 'rotateX(90deg) translateZ(calc(var(--book-h) / 2 - 3px))',
        }}
      />

      {/* 6. BOTTOM PAGES EDGE */}
      <div
        className="hero-book-face hero-book-pages-x"
        style={{
          width: 'calc(var(--book-w) - 4px)',
          height: 'calc(var(--book-d) - 3px)',
          left: '1px',
          top: 'calc((var(--book-h) - (var(--book-d) - 3px)) / 2)',
          transform: 'rotateX(-90deg) translateZ(calc(var(--book-h) / 2 - 3px))',
        }}
      />
    </>
  )
}

interface HeroBook3DProps {
  books?: Book[]
  variant?: 'hero' | 'detail'
  showControls?: boolean
  hideBook?: boolean
  pauseAnimation?: boolean
  bookAnchorRef?: RefObject<HTMLDivElement | null>
}

export function HeroBook3D({
  books,
  variant = 'hero',
  showControls,
  hideBook = false,
  pauseAnimation = false,
  bookAnchorRef,
}: HeroBook3DProps) {
  const displayBooks = books && books.length > 0 ? books : FALLBACK_FEATURED_BOOKS
  const isDetail = variant === 'detail'
  const shouldShowControls = showControls ?? (!isDetail && displayBooks.length > 1)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isDraggingUI, setIsDraggingUI] = useState(false)
  const [isFloatingMode, setIsFloatingMode] = useState(true)
  const [imgErrorIds, setImgErrorIds] = useState<Record<number, boolean>>({})

  const pivotRef = useRef<HTMLDivElement | null>(null)
  const frontSheenRef = useRef<HTMLDivElement | null>(null)
  const shadowRef = useRef<HTMLDivElement | null>(null)

  // 3D rotation & weightless levitation state stored in refs for 60fps animation
  const currentRot = useRef({ x: INITIAL_ROT_X, y: INITIAL_ROT_Y })
  const targetRot = useRef({ x: INITIAL_ROT_X, y: INITIAL_ROT_Y })
  const isDragging = useRef(false)
  const floatingModeRef = useRef(true)
  floatingModeRef.current = isFloatingMode
  const floatBlendRef = useRef(0)
  const floatPhaseRef = useRef(0)
  const idlePhaseRef = useRef(0)
  const resumeAutoAt = useRef(0)
  const lastPointer = useRef({ x: 0, y: 0 })
  const pointerDownPos = useRef({ x: 0, y: 0 })
  const pauseRef = useRef(pauseAnimation)
  pauseRef.current = pauseAnimation

  const safeIndex = activeIndex % displayBooks.length
  const activeBook = displayBooks[safeIndex] ?? FALLBACK_FEATURED_BOOKS[0]
  const theme = getBookTheme(activeBook)
  const hasValidCover = Boolean(activeBook.cover_url && !imgErrorIds[activeBook.id])

  // Reset to default floating mode when switching to a different book on detail page
  useEffect(() => {
    if (!isDetail) return
    setIsFloatingMode(true)
    floatingModeRef.current = true
    floatBlendRef.current = 0
    floatPhaseRef.current = 0
  }, [activeBook.id, isDetail])

  // Snap to canonical initial angle on detail page when switching books or while flight transition is running
  useEffect(() => {
    if (!isDetail && !pauseAnimation) return
    currentRot.current = { x: INITIAL_ROT_X, y: INITIAL_ROT_Y }
    targetRot.current = { x: INITIAL_ROT_X, y: INITIAL_ROT_Y }
    if (pauseAnimation) {
      floatBlendRef.current = 0
      floatPhaseRef.current = 0
      idlePhaseRef.current = 0
    }
    if (pivotRef.current) {
      pivotRef.current.style.transform = `rotateX(${INITIAL_ROT_X.toFixed(2)}deg) rotateY(${INITIAL_ROT_Y.toFixed(2)}deg)`
    }
    if (!pauseAnimation) {
      resumeAutoAt.current = performance.now() + 180
    }
  }, [activeBook.id, isDetail, pauseAnimation])

  // Time-based smooth continuous 360° auto-rotation + click-to-float weightless levitation loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      let floatX = 0
      let floatY = 0
      let swayX = 0
      let swayY = 0
      let swayZ = 0

      if (pauseRef.current) {
        currentRot.current.x = INITIAL_ROT_X
        currentRot.current.y = INITIAL_ROT_Y
        targetRot.current.x = INITIAL_ROT_X
        targetRot.current.y = INITIAL_ROT_Y
        floatBlendRef.current = 0
        idlePhaseRef.current = 0
      } else {
        const targetBlend = floatingModeRef.current && !isDragging.current ? 1 : 0
        floatBlendRef.current += (targetBlend - floatBlendRef.current) * Math.min(1, dt * 4.5)
        const b = floatBlendRef.current

        if (!isDragging.current) {
          idlePhaseRef.current += dt
          if (!floatingModeRef.current && now >= resumeAutoAt.current) {
            targetRot.current.y += AUTO_ROTATE_DEG_PER_SEC * dt
            targetRot.current.x += (INITIAL_ROT_X - targetRot.current.x) * Math.min(1, dt * 1.5)
          }
          if (b > 0.005) {
            floatPhaseRef.current += dt
          }
        }

        const ease = isDragging.current ? 0.3 : 0.14
        currentRot.current.x += (targetRot.current.x - currentRot.current.x) * ease
        currentRot.current.y += (targetRot.current.y - currentRot.current.y) * ease

        // Subtle idle bob when rotating normally, smoothly blending into weightless 3D levitation when clicked
        const idleY = isDragging.current ? 0 : -Math.sin(idlePhaseRef.current * 1.25) * 3.5 * (1 - b)
        const t = floatPhaseRef.current
        const levitateY = (-10 - Math.sin(t * 1.65) * 10) * b
        floatY = idleY + levitateY
        floatX = Math.sin(t * 0.95) * 4 * b
        swayY = Math.sin(t * 1.15) * 9 * b
        swayX = Math.cos(t * 1.35) * 4.5 * b
        swayZ = Math.sin(t * 0.85) * 2.4 * b
      }

      const rx = currentRot.current.x + swayX
      const ry = currentRot.current.y + swayY
      const radY = (ry * Math.PI) / 180
      const sinY = Math.sin(radY)
      const cosY = Math.cos(radY)

      if (pivotRef.current) {
        pivotRef.current.style.transform = `translate3d(${floatX.toFixed(2)}px, ${floatY.toFixed(2)}px, 0px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${swayZ.toFixed(2)}deg)`
      }

      // Subtle satin laminated reflection sweep across front cover
      if (frontSheenRef.current) {
        const shift = 48 + sinY * 66
        const intensity = 0.09 + Math.max(0, cosY) * 0.14
        const secondary = shift + 22
        frontSheenRef.current.style.background = `linear-gradient(118deg, transparent ${(shift - 30).toFixed(1)}%, rgba(255,255,255,${(intensity * 0.25).toFixed(2)}) ${(shift - 12).toFixed(1)}%, rgba(255,255,255,${intensity.toFixed(2)}) ${shift.toFixed(1)}%, rgba(255,255,255,${(intensity * 0.72).toFixed(2)}) ${(shift + 5).toFixed(1)}%, rgba(255,255,255,${(intensity * 0.12).toFixed(2)}) ${(shift + 13).toFixed(1)}%, rgba(255,255,255,${(intensity * 0.28).toFixed(2)}) ${secondary.toFixed(1)}%, transparent ${(secondary + 14).toFixed(1)}%)`
      }

      if (shadowRef.current) {
        const liftRatio = Math.max(0, Math.min(1, -floatY / 24))
        const absCosY = Math.abs(cosY)
        const absSinY = Math.abs(sinY)
        const projectedWidth = Math.min(1, absCosY + absSinY * 0.28)
        const scaleX = projectedWidth * (1 - liftRatio * 0.14)
        const scaleY = (0.78 + absCosY * 0.22) * (1 - liftRatio * 0.14)
        shadowRef.current.style.transform = `translateX(${floatX.toFixed(2)}px) scaleX(${scaleX.toFixed(3)}) scaleY(${scaleY.toFixed(3)})`
        shadowRef.current.style.opacity = ((0.72 + absCosY * 0.28) * (1 - liftRatio * 0.24)).toFixed(3)
      }

      rafId = window.requestAnimationFrame(animate)
    }

    rafId = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    isDragging.current = true
    setIsDraggingUI(true)
    lastPointer.current = { x: e.clientX, y: e.clientY }
    pointerDownPos.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return
    const dx = e.clientX - lastPointer.current.x
    const dy = e.clientY - lastPointer.current.y
    lastPointer.current = { x: e.clientX, y: e.clientY }

    targetRot.current.y += dx * 0.65
    targetRot.current.x = Math.max(-42, Math.min(42, targetRot.current.x - dy * 0.45))
  }

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return
    isDragging.current = false
    setIsDraggingUI(false)

    const moved = Math.hypot(
      e.clientX - pointerDownPos.current.x,
      e.clientY - pointerDownPos.current.y,
    )

    if (moved < 6) {
      const nextFloating = !floatingModeRef.current
      floatingModeRef.current = nextFloating
      setIsFloatingMode(nextFloating)
      if (nextFloating) {
        targetRot.current.x = currentRot.current.x
        targetRot.current.y = currentRot.current.y
        floatPhaseRef.current = 0
      } else {
        resumeAutoAt.current = 0
      }
    } else if (!floatingModeRef.current) {
      resumeAutoAt.current = performance.now() + 800
    }

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  const handleSelectBook = (index: number) => {
    const normalized = (index + displayBooks.length) % displayBooks.length
    setActiveIndex(normalized)
    const currentCycle = Math.round(targetRot.current.y / 360) * 360
    targetRot.current.y = currentCycle + INITIAL_ROT_Y
    targetRot.current.x = INITIAL_ROT_X
    resumeAutoAt.current = performance.now() + 900
  }

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Ambient backlight glow behind the 3D book */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-700 ${
          isDetail
            ? 'h-72 w-72 sm:h-80 sm:w-80 lg:h-96 lg:w-96 opacity-35'
            : 'h-80 w-80 sm:h-96 sm:w-96 opacity-50'
        }`}
        style={{
          background: `radial-gradient(circle, ${theme.accentColor}70 0%, #0077D748 45%, transparent 72%)`,
        }}
      />

      {/* Interactive 3D Stage */}
      <div
        role="region"
        aria-label={`Ilustrasi buku 3D ${activeBook.title}. Geser untuk memutar 360 derajat, atau klik untuk ${isFloatingMode ? 'putar otomatis' : 'kembali melayang'}.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`${
          isDetail
            ? 'hero-book-stage-detail h-[370px] sm:h-[410px] lg:h-[465px] max-w-[420px]'
            : 'hero-book-stage h-[360px] sm:h-[420px] lg:h-[460px] max-w-[420px]'
        } relative z-10 flex w-full items-center justify-center touch-none ${
          isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          ref={bookAnchorRef}
          style={{
            width: 'var(--book-w)',
            height: 'var(--book-h)',
            transformStyle: 'preserve-3d',
            visibility: hideBook ? 'hidden' : 'visible',
          }}
        >
          <div ref={pivotRef} className="hero-book-pivot">
            <Book3DModel
              book={activeBook}
              hasValidCover={hasValidCover}
              onCoverError={() =>
                setImgErrorIds((prev) => ({ ...prev, [activeBook.id]: true }))
              }
              frontSheenRef={frontSheenRef}
              eagerImage={isDetail}
            />
          </div>
        </div>
      </div>

      {/* Responsive Soft 3D Ground Shadow — true smooth ellipse with no boxy blur edges */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className={`pointer-events-none -mt-5 h-5 sm:h-6 rounded-full transition-none ${
          isDetail
            ? 'w-56 sm:w-64 lg:w-72'
            : 'w-56 sm:w-68'
        }`}
        style={{
          visibility: hideBook ? 'hidden' : 'visible',
          background: isDetail
            ? 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0, 23, 67, 0.26) 0%, rgba(0, 23, 67, 0.14) 34%, rgba(0, 23, 67, 0.045) 64%, transparent 100%)'
            : 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0, 6, 20, 0.56) 0%, rgba(0, 6, 20, 0.30) 36%, rgba(0, 6, 20, 0.09) 66%, transparent 100%)',
        }}
      />

      {isDetail && (
        <p className="relative z-10 mt-3 text-[11px] font-medium text-slate-400">
          {isFloatingMode
            ? 'Geser untuk memutar • Klik untuk putar otomatis'
            : 'Putar otomatis aktif • Klik untuk kembali melayang'}
        </p>
      )}

      {/* Minimal Cover Switcher (< • • • >) */}
      {shouldShowControls && (
        <div className="relative z-10 mt-3 flex items-center gap-2 text-blue-200/80">
          <button
            type="button"
            onClick={() => handleSelectBook(safeIndex - 1)}
            className="flex h-7 w-7 items-center justify-center rounded-full text-blue-200/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            aria-label="Sampul sebelumnya"
            title="Sampul sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih sampul buku">
            {displayBooks.map((book, idx) => {
              const isActive = idx === safeIndex
              return (
                <button
                  key={`${book.id}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectBook(idx)}
                  title={book.title}
                  aria-label={`Sampul ${book.title}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive ? 'w-5 bg-sky-300' : 'w-1.5 bg-white/30 hover:bg-white/60'
                  }`}
                />
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => handleSelectBook(safeIndex + 1)}
            className="flex h-7 w-7 items-center justify-center rounded-full text-blue-200/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            aria-label="Sampul berikutnya"
            title="Sampul berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
