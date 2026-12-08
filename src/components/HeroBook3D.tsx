import { useEffect, useRef, useState, type PointerEvent } from 'react'

export interface ShowcaseBook {
  id: number | null
  title: string
  author: string
  category: string
  inventoryNo: string
  shelfCode: string
  year: number
  coverUrl: string
  synopsis: string
  spineColor: string
  backColor: string
  accentColor: string
}

const DEFAULT_SHOWCASE_BOOKS: ShowcaseBook[] = [
  {
    id: 3,
    title: 'Ada Jejak di Kaki Ciremai',
    author: 'Wenny Oktavia',
    category: 'Budaya & Nusantara',
    inventoryNo: '0003/A-PN/2024',
    shelfCode: 'Rak A',
    year: 2020,
    coverUrl: '/images/buku1.jpeg',
    synopsis:
      'Petualangan seru menelusuri jejak sejarah, kearifan lokal, dan kisah Nusantara di kaki Gunung Ciremai.',
    spineColor: '#124645',
    backColor: '#0D3438',
    accentColor: '#FCD34D',
  },
  {
    id: 5,
    title: 'Aduh, Beru Berulah Lagi',
    author: 'Lydia Angela',
    category: 'Fabel & Satwa',
    inventoryNo: '0005/A-PN/2024',
    shelfCode: 'Rak A',
    year: 2022,
    coverUrl: '/images/buku2.jpeg',
    synopsis:
      'Kisah fabel hangat tentang Beru si beruang dan sahabat-sahabat hutannya yang penuh pelajaran empati.',
    spineColor: '#7A3E1D',
    backColor: '#562A13',
    accentColor: '#FDBA74',
  },
  {
    id: 4,
    title: 'Adik Kecil dan Kucing',
    author: 'Wulanita Kuswotanti',
    category: 'Fabel & Satwa',
    inventoryNo: '0004/A-PN/2024',
    shelfCode: 'Rak A',
    year: 2022,
    coverUrl: '/images/buku3.jpeg',
    synopsis:
      'Cerita manis untuk pembaca cilik tentang kasih sayang, keberanian, dan persahabatan dengan seekor kucing.',
    spineColor: '#3E6B4F',
    backColor: '#2B4C38',
    accentColor: '#BBF7D0',
  },
  {
    id: 1,
    title: 'Ada Apa di Balik Hutan',
    author: 'Felicia Siantidewi',
    category: 'Sains & Alam',
    inventoryNo: '0001/A-PN/2024',
    shelfCode: 'Rak A',
    year: 2022,
    coverUrl: '/images/covers/book-1.jpg',
    synopsis:
      'Menumbuhkan rasa ingin tahu dan kecintaan pada ekosistem alam melalui kisah misterius di balik pepohonan.',
    spineColor: '#164536',
    backColor: '#0E2E24',
    accentColor: '#6EE7B7',
  },
  {
    id: 10,
    title: 'Alina dan Irama Bambu',
    author: 'Oky E. Noorsari',
    category: 'Budaya & Nusantara',
    inventoryNo: '0010/A-PN/2024',
    shelfCode: 'Rak A',
    year: 2022,
    coverUrl: '/images/covers/book-10.jpg',
    synopsis:
      'Mengenal keindahan permainan tradisional dan harmoni musik bambu dalam kebersamaan anak-anak Nusantara.',
    spineColor: '#0F696B',
    backColor: '#0A494B',
    accentColor: '#67E8F9',
  },
  {
    id: 25,
    title: 'Batik Tambal Anom',
    author: 'Dewi Nastiti',
    category: 'Budaya & Nusantara',
    inventoryNo: '0025/A-PN/2024',
    shelfCode: 'Rak A',
    year: 2022,
    coverUrl: '/images/covers/book-25.jpg',
    synopsis:
      'Kisah ketekunan Anom dalam melestarikan motif batik tambal warisan keluarga dan kebudayaan Indonesia.',
    spineColor: '#753D1A',
    backColor: '#4F2810',
    accentColor: '#FDE68A',
  },
]

const INITIAL_ROT_X = -8
const INITIAL_ROT_Y = -28
const AUTO_ROTATE_DEG_PER_SEC = 26

interface HeroBook3DProps {
  books?: ShowcaseBook[]
}

export function HeroBook3D({ books = DEFAULT_SHOWCASE_BOOKS }: HeroBook3DProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isDraggingUI, setIsDraggingUI] = useState(false)

  const pivotRef = useRef<HTMLDivElement | null>(null)
  const sheenRef = useRef<HTMLDivElement | null>(null)
  const shadowRef = useRef<HTMLDivElement | null>(null)

  // 3D rotation state stored in refs for zero-re-render 60fps animation
  const currentRot = useRef({ x: INITIAL_ROT_X, y: INITIAL_ROT_Y })
  const targetRot = useRef({ x: INITIAL_ROT_X, y: INITIAL_ROT_Y })
  const isDragging = useRef(false)
  const resumeAutoAt = useRef(0)
  const lastPointer = useRef({ x: 0, y: 0 })
  const pointerDownPos = useRef({ x: 0, y: 0 })

  // Time-based smooth continuous 360° auto-rotation loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (!isDragging.current && now >= resumeAutoAt.current) {
        targetRot.current.y += AUTO_ROTATE_DEG_PER_SEC * dt
        // Gently return vertical tilt toward balanced showcase angle
        targetRot.current.x += (INITIAL_ROT_X - targetRot.current.x) * Math.min(1, dt * 1.5)
      }

      const ease = isDragging.current ? 0.3 : 0.14
      currentRot.current.x += (targetRot.current.x - currentRot.current.x) * ease
      currentRot.current.y += (targetRot.current.y - currentRot.current.y) * ease

      const rx = currentRot.current.x
      const ry = currentRot.current.y

      if (pivotRef.current) {
        pivotRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
      }

      if (sheenRef.current) {
        const rad = (ry * Math.PI) / 180
        const shift = 50 + Math.sin(rad) * 45
        const opacity = Math.max(0.05, Math.min(0.28, 0.16 + Math.sin(rad) * 0.12))
        sheenRef.current.style.background = `linear-gradient(115deg, transparent ${shift - 30}%, rgba(255,255,255,${opacity.toFixed(2)}) ${shift}%, transparent ${shift + 30}%)`
      }

      if (shadowRef.current) {
        const rad = (ry * Math.PI) / 180
        const scaleX = 0.62 + Math.abs(Math.cos(rad)) * 0.38
        shadowRef.current.style.transform = `scaleX(${scaleX.toFixed(3)})`
      }

      rafId = window.requestAnimationFrame(animate)
    }

    rafId = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  const activeBook = books[activeIndex % books.length] ?? DEFAULT_SHOWCASE_BOOKS[0]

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

    // Quick click/tap without dragging switches to the next book cover
    if (moved < 6 && books.length > 1) {
      setActiveIndex((prev) => (prev + 1) % books.length)
      resumeAutoAt.current = performance.now() + 250
    } else {
      // Resume smooth auto-rotation shortly after manual drag ends
      resumeAutoAt.current = performance.now() + 800
    }

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Ambient backlight glow behind the 3D book */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 sm:h-96 sm:w-96 rounded-full opacity-45 blur-3xl transition-colors duration-700"
        style={{
          background: `radial-gradient(circle, ${activeBook.accentColor}66 0%, #0077D744 45%, transparent 72%)`,
        }}
      />

      {/* Interactive 3D Stage */}
      <div
        role="region"
        aria-label={`Ilustrasi buku 3D ${activeBook.title}. Geser untuk memutar atau klik untuk mengganti cover.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`hero-book-stage relative z-10 flex h-[360px] sm:h-[420px] lg:h-[460px] w-full max-w-[420px] items-center justify-center touch-none ${
          isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="hero-book-float"
          style={{
            transformStyle: 'preserve-3d',
            animationPlayState: isDraggingUI ? 'paused' : 'running',
          }}
        >
          <div ref={pivotRef} className="hero-book-pivot">
            {/* 1. FRONT COVER (outer) */}
            <div
              className="hero-book-face inset-0 overflow-hidden rounded-r-[12px] rounded-l-[3px] shadow-2xl"
              style={{
                transform: 'translateZ(calc(var(--book-d) / 2))',
                backgroundColor: activeBook.spineColor,
              }}
            >
              <img
                src={activeBook.coverUrl}
                alt={activeBook.title}
                draggable={false}
                className="h-full w-full object-cover"
              />
              {/* Spine crease & subtle hardcover depth */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/40 via-black/10 to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 left-[13px] w-[1.5px] bg-black/25" />
              <div className="pointer-events-none absolute inset-y-0 left-[14.5px] w-px bg-white/25" />
              <div className="pointer-events-none absolute inset-0 rounded-r-[12px] rounded-l-[3px] ring-1 ring-inset ring-white/15" />
              {/* Dynamic rotating specular sheen */}
              <div ref={sheenRef} className="pointer-events-none absolute inset-0" />
            </div>

            {/* 1b. FRONT COVER INNER ENDPAPER */}
            <div
              className="hero-book-face inset-0 rounded-l-[12px] rounded-r-[3px] bg-[#ECE5D5]"
              style={{
                transform: 'translateZ(calc(var(--book-d) / 2 - 2px)) rotateY(180deg)',
              }}
            />

            {/* 2. BACK COVER (outer) */}
            <div
              className="hero-book-face inset-0 flex flex-col justify-between overflow-hidden rounded-l-[12px] rounded-r-[3px] p-6 text-white shadow-2xl"
              style={{
                transform: 'rotateY(180deg) translateZ(calc(var(--book-d) / 2))',
                background: `linear-gradient(155deg, ${activeBook.spineColor} 0%, ${activeBook.backColor} 100%)`,
              }}
            >
              {/* Mirror spine groove on local right edge */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/35 via-black/10 to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 right-[13px] w-[1.5px] bg-black/25" />
              <div className="pointer-events-none absolute inset-0 rounded-l-[12px] rounded-r-[3px] ring-1 ring-inset ring-white/15" />

              <div className="relative z-10 pr-2">
                <span
                  className="inline-block rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-white/15"
                  style={{ color: activeBook.accentColor }}
                >
                  {activeBook.category}
                </span>
                <h3 className="mt-3 font-display text-base sm:text-lg font-bold leading-snug text-white line-clamp-2">
                  {activeBook.title}
                </h3>
                <p className="mt-1 text-xs text-white/75">{activeBook.author}</p>
                <p className="mt-4 text-xs leading-relaxed text-white/80 line-clamp-5">
                  {activeBook.synopsis}
                </p>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-2 border-t border-white/15 pt-3.5 pr-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                    Nomporejo Moco
                  </p>
                  <p className="font-mono text-[10px] text-white/85">{activeBook.inventoryNo}</p>
                </div>
                {/* Stylized mini barcode */}
                <div className="flex flex-col items-center rounded bg-white/95 px-2.5 py-1.5">
                  <div className="flex h-5 items-stretch gap-[1.5px]">
                    {[2, 1, 2, 1, 1, 2, 1, 2, 1, 2, 1].map((w, i) => (
                      <span
                        key={i}
                        className="bg-slate-900"
                        style={{ width: `${w}px` }}
                      />
                    ))}
                  </div>
                  <span className="mt-0.5 font-mono text-[7px] font-bold tracking-widest text-slate-800">
                    {activeBook.shelfCode}
                  </span>
                </div>
              </div>
            </div>

            {/* 2b. BACK COVER INNER ENDPAPER */}
            <div
              className="hero-book-face inset-0 rounded-r-[12px] rounded-l-[3px] bg-[#ECE5D5]"
              style={{
                transform: 'translateZ(calc(var(--book-d) / -2 + 2px))',
              }}
            />

            {/* 3. SPINE (LEFT FACE) */}
            <div
              className="hero-book-face top-0 flex flex-col items-center justify-between overflow-hidden rounded-[2px] py-5 text-white"
              style={{
                width: 'var(--book-d)',
                height: 'var(--book-h)',
                left: 'calc((var(--book-w) - var(--book-d)) / 2)',
                transform: 'rotateY(-90deg) translateZ(calc(var(--book-w) / 2))',
                background: `linear-gradient(90deg, rgba(0,0,0,0.32) 0%, transparent 18%, rgba(255,255,255,0.12) 48%, transparent 82%, rgba(0,0,0,0.3) 100%), ${activeBook.spineColor}`,
              }}
            >
              <span className="h-2 w-4 rounded-full bg-white/40" />
              <span
                className="font-display text-xs font-semibold tracking-wide text-white/95 truncate max-h-[240px]"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                {activeBook.title}
              </span>
              <span
                className="font-mono text-[9px] font-bold tracking-wider uppercase"
                style={{ color: activeBook.accentColor }}
              >
                NM
              </span>
            </div>

            {/* 4. FORE-EDGE PAGES (RIGHT FACE, recessed under hardcover) */}
            <div
              className="hero-book-face hero-book-pages-y"
              style={{
                width: 'calc(var(--book-d) - 4px)',
                height: 'calc(var(--book-h) - 8px)',
                top: '4px',
                left: 'calc((var(--book-w) - (var(--book-d) - 4px)) / 2)',
                transform: 'rotateY(90deg) translateZ(calc(var(--book-w) / 2 - 4px))',
              }}
            />

            {/* 5. TOP PAGES EDGE */}
            <div
              className="hero-book-face hero-book-pages-x"
              style={{
                width: 'calc(var(--book-w) - 5px)',
                height: 'calc(var(--book-d) - 4px)',
                left: '1px',
                top: 'calc((var(--book-h) - (var(--book-d) - 4px)) / 2)',
                transform: 'rotateX(90deg) translateZ(calc(var(--book-h) / 2 - 4px))',
              }}
            />

            {/* 6. BOTTOM PAGES EDGE */}
            <div
              className="hero-book-face hero-book-pages-x"
              style={{
                width: 'calc(var(--book-w) - 5px)',
                height: 'calc(var(--book-d) - 4px)',
                left: '1px',
                top: 'calc((var(--book-h) - (var(--book-d) - 4px)) / 2)',
                transform: 'rotateX(-90deg) translateZ(calc(var(--book-h) / 2 - 4px))',
              }}
            />
          </div>
        </div>
      </div>

      {/* Responsive Soft 3D Ground Shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="-mt-3 h-5 w-56 sm:w-68 rounded-full bg-black/45 blur-lg transition-none"
      />
    </div>
  )
}
