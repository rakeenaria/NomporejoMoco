import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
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
  endRect: RectSnapshot | null
  endDepthPx: number
  phase: 'waiting-target' | 'priming' | 'flying'
}

interface BookTransitionContextValue {
  startBookTransition: (
    book: Book,
    sourceEl: HTMLElement | null,
    startRot?: RotationSnapshot
  ) => void
  registerTargetRect: (bookId: number, rect: RectSnapshot, depthPx?: number) => void
  isTransitioningBook: (bookId: number) => boolean
}

const FLIGHT_DURATION_MS = 560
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
  onComplete,
}: {
  transition: ActiveBookTransition
  onComplete: (token: number) => void
}) {
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [transition.token])

  const { book, startRect, startRot, endRect, endDepthPx, phase } = transition
  const isFlying = phase === 'flying'

  const baseRect = endRect ?? startRect
  let outerTransform = 'translate3d(0px, 0px, 0px) scale(1, 1)'

  if (endRect && !isFlying) {
    const startCx = startRect.left + startRect.width / 2
    const startCy = startRect.top + startRect.height / 2
    const endCx = endRect.left + endRect.width / 2
    const endCy = endRect.top + endRect.height / 2
    const dx = startCx - endCx
    const dy = startCy - endCy
    const sx = startRect.width / Math.max(1, endRect.width)
    const sy = startRect.height / Math.max(1, endRect.height)
    outerTransform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
  }

  const targetRotX = isFlying ? INITIAL_ROT_X : startRot.x
  const targetRotY = isFlying ? INITIAL_ROT_Y : startRot.y

  const bookCssVars = {
    '--book-w': `${baseRect.width}px`,
    '--book-h': `${baseRect.height}px`,
    '--book-d': `${endRect ? endDepthPx : 18}px`,
  } as CSSProperties

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <div
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === 'transform' && isFlying) {
            onComplete(transition.token)
          }
        }}
        style={{
          position: 'fixed',
          left: `${baseRect.left}px`,
          top: `${baseRect.top}px`,
          width: `${baseRect.width}px`,
          height: `${baseRect.height}px`,
          transformOrigin: 'center center',
          transform: outerTransform,
          transition: isFlying
            ? `transform ${FLIGHT_DURATION_MS}ms ${FLIGHT_EASING}`
            : 'none',
          willChange: 'transform',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            perspective: '1500px',
            perspectiveOrigin: '50% 50%',
            ...bookCssVars,
          }}
        >
          <div
            className="hero-book-pivot"
            style={{
              transform: `rotateX(${targetRotX.toFixed(2)}deg) rotateY(${targetRotY.toFixed(2)}deg)`,
              transition: isFlying
                ? `transform ${FLIGHT_DURATION_MS}ms ${FLIGHT_EASING}`
                : 'none',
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
        endRect: null,
        endDepthPx: 20,
        phase: 'waiting-target',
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

  const registerTargetRect = useCallback(
    (bookId: number, rect: RectSnapshot, depthPx = 20) => {
      if (rect.width < 16 || rect.height < 16) return
      setActiveTransition((prev) => {
        if (!prev || prev.book.id !== bookId || prev.phase !== 'waiting-target') return prev
        return {
          ...prev,
          endRect: rect,
          endDepthPx: depthPx,
          phase: 'priming',
        }
      })
    },
    []
  )

  const isTransitioningBook = useCallback(
    (bookId: number) => Boolean(activeTransition && activeTransition.book.id === bookId),
    [activeTransition]
  )

  // Orchestrate phase transitions and safety fallbacks
  useEffect(() => {
    if (!activeTransition) return
    const { token, phase } = activeTransition

    if (phase === 'waiting-target') {
      const timeout = window.setTimeout(() => completeTransition(token), 380)
      return () => window.clearTimeout(timeout)
    }

    if (phase === 'priming') {
      let raf2 = 0
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setActiveTransition((prev) =>
            prev && prev.token === token && prev.phase === 'priming'
              ? { ...prev, phase: 'flying' }
              : prev
          )
        })
      })
      return () => {
        window.cancelAnimationFrame(raf1)
        window.cancelAnimationFrame(raf2)
      }
    }

    if (phase === 'flying') {
      const fallback = window.setTimeout(
        () => completeTransition(token),
        FLIGHT_DURATION_MS + 120
      )
      return () => window.clearTimeout(fallback)
    }
  }, [activeTransition, completeTransition])

  // Cancel cleanly if user navigates away mid-flight
  useEffect(() => {
    if (!activeTransition) return
    if (
      activeTransition.phase !== 'waiting-target' &&
      location.pathname !== activeTransition.targetPath
    ) {
      setActiveTransition(null)
    }
  }, [activeTransition, location.pathname])

  return (
    <BookTransitionContext.Provider
      value={{ startBookTransition, registerTargetRect, isTransitioningBook }}
    >
      {children}
      {activeTransition && (
        <FlyingBookOverlay
          transition={activeTransition}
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
