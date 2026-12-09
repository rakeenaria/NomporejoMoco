import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Book3DModel,
  INITIAL_ROT_X,
  INITIAL_ROT_Y,
} from '../components/HeroBook3D'
import type { Book } from '../types/library'
import { getBookDetailPath } from '../utils/formatters'

export interface RectSnapshot {
  left: number
  top: number
  width: number
  height: number
}

export interface RotationSnapshot {
  x: number
  y: number
}

interface ActiveBookTransition {
  token: number
  book: Book
  targetPath: string
  startRect: RectSnapshot
  startRot: RotationSnapshot
  targetEl: HTMLElement | null
  targetRevealed: boolean
}

interface BookTransitionContextValue {
  startBookTransition: (
    book: Book,
    sourceEl: HTMLElement | null,
    startRot?: RotationSnapshot
  ) => void
  registerTargetElement: (bookId: number, el: HTMLElement | null) => void
  isBookHiddenForTransition: (bookId: number) => boolean
  isBookPausedForTransition: (bookId: number) => boolean
}

const FLIGHT_DURATION_MS = 580
const FLIGHT_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

const BookTransitionContext = createContext<BookTransitionContextValue | null>(null)

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function FlyingBookOverlay({
  transition,
  onRevealTarget,
  onComplete,
}: {
  transition: ActiveBookTransition
  onRevealTarget: (token: number) => void
  onComplete: (token: number) => void
}) {
  const [imgError, setImgError] = useState(false)
  const moverRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const pivotRef = useRef<HTMLDivElement | null>(null)
  const veilRef = useRef<HTMLDivElement | null>(null)
  const startedTokenRef = useRef<number | null>(null)

  useEffect(() => {
    setImgError(false)
  }, [transition.token])

  const startRectRef = useRef(transition.startRect)
  const startRotRef = useRef(transition.startRot)
  startRectRef.current = transition.startRect
  startRotRef.current = transition.startRot

  const { token, targetEl } = transition

  // Run synchronous FLIP measurement + Web Animations API flight before paint (zero freeze, zero jump)
  useLayoutEffect(() => {
    if (!targetEl || startedTokenRef.current === token) return

    const startRect = startRectRef.current
    const startRot = startRotRef.current
    const moverEl = moverRef.current
    const stageEl = stageRef.current
    const pivotEl = pivotRef.current
    if (!moverEl || !stageEl || !pivotEl) return

    const endRect = targetEl.getBoundingClientRect()
    if (endRect.width < 16 || endRect.height < 16) return

    startedTokenRef.current = token
    const depthRaw = window.getComputedStyle(targetEl).getPropertyValue('--book-d').trim()
    const depthPx = Number.parseFloat(depthRaw) || 22

    // Place overlay box at exact destination geometry
    moverEl.style.left = `${endRect.left}px`
    moverEl.style.top = `${endRect.top}px`
    moverEl.style.width = `${endRect.width}px`
    moverEl.style.height = `${endRect.height}px`

    stageEl.style.setProperty('--book-w', `${endRect.width}px`)
    stageEl.style.setProperty('--book-h', `${endRect.height}px`)
    stageEl.style.setProperty('--book-d', `${depthPx}px`)

    const startCx = startRect.left + startRect.width / 2
    const startCy = startRect.top + startRect.height / 2
    const endCx = endRect.left + endRect.width / 2
    const endCy = endRect.top + endRect.height / 2
    const dx = startCx - endCx
    const dy = startCy - endCy
    const sx = startRect.width / Math.max(1, endRect.width)
    const sy = startRect.height / Math.max(1, endRect.height)

    // Subtle upward arc at midpoint so the book glides naturally across the page
    const arcLift = Math.min(28, Math.max(12, Math.hypot(dx, dy) * 0.06))
    const midX = dx * 0.44
    const midY = dy * 0.44 - arcLift
    const midSx = sx + (1 - sx) * 0.62
    const midSy = sy + (1 - sy) * 0.62

    const moverAnim = moverEl.animate(
      [
        {
          transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
        },
        {
          offset: 0.45,
          transform: `translate3d(${midX.toFixed(2)}px, ${midY.toFixed(2)}px, 0px) scale(${midSx.toFixed(4)}, ${midSy.toFixed(4)})`,
        },
        {
          transform: 'translate3d(0px, 0px, 0px) scale(1, 1)',
        },
      ],
      {
        duration: FLIGHT_DURATION_MS,
        easing: FLIGHT_EASING,
        fill: 'forwards',
      }
    )

    const pivotAnim = pivotEl.animate(
      [
        { transform: `rotateX(${startRot.x.toFixed(2)}deg) rotateY(${startRot.y.toFixed(2)}deg)` },
        { transform: `rotateX(${INITIAL_ROT_X.toFixed(2)}deg) rotateY(${INITIAL_ROT_Y.toFixed(2)}deg)` },
      ],
      {
        duration: FLIGHT_DURATION_MS,
        easing: FLIGHT_EASING,
        fill: 'forwards',
      }
    )

    const veilAnim = veilRef.current?.animate(
      [{ opacity: 0.68 }, { opacity: 0 }],
      {
        duration: 340,
        easing: 'ease-out',
        fill: 'forwards',
      }
    )

    let cancelled = false
    let cleanupRaf = 0

    const finishFlight = () => {
      if (cancelled) return
      // Reveal the real HeroBook3D underneath FIRST, then unmount overlay on next painted frame (zero flicker!)
      onRevealTarget(token)
      cleanupRaf = window.requestAnimationFrame(() => {
        if (!cancelled) onComplete(token)
      })
    }

    moverAnim.finished.then(finishFlight).catch(finishFlight)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(cleanupRaf)
      moverAnim.cancel()
      pivotAnim.cancel()
      veilAnim?.cancel()
    }
  }, [token, targetEl, onRevealTarget, onComplete])

  const { book, startRect, startRot } = transition

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {/* Soft paper crossfade veil behind the flying book */}
      <div
        ref={veilRef}
        className="fixed inset-0 bg-[#F8F7F4]"
        style={{ opacity: 0.68 }}
      />

      <div
        ref={moverRef}
        style={{
          position: 'fixed',
          left: `${startRect.left}px`,
          top: `${startRect.top}px`,
          width: `${startRect.width}px`,
          height: `${startRect.height}px`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        <div
          ref={stageRef}
          style={{
            width: '100%',
            height: '100%',
            perspective: '1500px',
            perspectiveOrigin: '50% 50%',
            ['--book-w' as string]: `${startRect.width}px`,
            ['--book-h' as string]: `${startRect.height}px`,
            ['--book-d' as string]: '20px',
          }}
        >
          <div
            ref={pivotRef}
            className="hero-book-pivot"
            style={{
              transform: `rotateX(${startRot.x.toFixed(2)}deg) rotateY(${startRot.y.toFixed(2)}deg)`,
            }}
          >
            <Book3DModel
              book={book}
              hasValidCover={Boolean(book.cover_url && !imgError)}
              onCoverError={() => setImgError(true)}
              eagerImage
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export function BookTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const tokenRef = useRef(0)
  const [activeTransition, setActiveTransition] = useState<ActiveBookTransition | null>(null)

  const revealTarget = useCallback((token: number) => {
    setActiveTransition((prev) =>
      prev && prev.token === token ? { ...prev, targetRevealed: true } : prev
    )
  }, [])

  const completeTransition = useCallback((token: number) => {
    setActiveTransition((prev) => (prev && prev.token === token ? null : prev))
  }, [])

  const startBookTransition = useCallback(
    (book: Book, sourceEl: HTMLElement | null, startRot: RotationSnapshot = { x: 0, y: 0 }) => {
      const targetPath = getBookDetailPath(book)

      if (!sourceEl || prefersReducedMotion()) {
        navigate(targetPath, { state: { book } })
        return
      }

      const rect = sourceEl.getBoundingClientRect()
      if (rect.width < 16 || rect.height < 16) {
        navigate(targetPath, { state: { book } })
        return
      }

      const token = ++tokenRef.current
      setActiveTransition({
        token,
        book,
        targetPath,
        startRect: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
        startRot,
        targetEl: null,
        targetRevealed: false,
      })

      navigate(targetPath, {
        state: {
          book,
          fromBookTransition: true,
        },
      })
    },
    [navigate]
  )

  const registerTargetElement = useCallback((bookId: number, el: HTMLElement | null) => {
    if (!el) return
    setActiveTransition((prev) => {
      if (!prev || prev.book.id !== bookId || prev.targetEl === el) return prev
      return { ...prev, targetEl: el }
    })
  }, [])

  const isBookHiddenForTransition = useCallback(
    (bookId: number) =>
      Boolean(
        activeTransition &&
          activeTransition.book.id === bookId &&
          !activeTransition.targetRevealed
      ),
    [activeTransition]
  )

  const isBookPausedForTransition = useCallback(
    (bookId: number) => Boolean(activeTransition && activeTransition.book.id === bookId),
    [activeTransition]
  )

  // Safety timeout if destination never mounts or animation never resolves
  useEffect(() => {
    if (!activeTransition) return
    const { token, targetEl } = activeTransition
    const ms = targetEl ? FLIGHT_DURATION_MS + 250 : 450
    const timeout = window.setTimeout(() => completeTransition(token), ms)
    return () => window.clearTimeout(timeout)
  }, [activeTransition, completeTransition])

  // Cancel cleanly if user navigates away mid-flight
  useEffect(() => {
    if (!activeTransition) return
    if (activeTransition.targetEl && location.pathname !== activeTransition.targetPath) {
      setActiveTransition(null)
    }
  }, [activeTransition, location.pathname])

  return (
    <BookTransitionContext.Provider
      value={{
        startBookTransition,
        registerTargetElement,
        isBookHiddenForTransition,
        isBookPausedForTransition,
      }}
    >
      {children}
      {activeTransition && (
        <FlyingBookOverlay
          transition={activeTransition}
          onRevealTarget={revealTarget}
          onComplete={completeTransition}
        />
      )}
    </BookTransitionContext.Provider>
  )
}

export function useBookTransition() {
  const ctx = useContext(BookTransitionContext)
  if (!ctx) {
    throw new Error('useBookTransition must be used within a BookTransitionProvider')
  }
  return ctx
}
