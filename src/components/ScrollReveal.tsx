import { useEffect, useRef, useState, type ReactNode } from 'react'

interface ScrollRevealProps {
  children: ReactNode
  delayMs?: number
  className?: string
}

export function ScrollReveal({
  children,
  delayMs = 0,
  className = '',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [revealed, setRevealed] = useState(() => {
    if (typeof window === 'undefined') return true
    if (typeof IntersectionObserver === 'undefined') return true
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  })

  useEffect(() => {
    if (revealed) return
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            setRevealed(true)
            observer.disconnect()
            break
          }
        }
      },
      {
        threshold: 0.02,
        rootMargin: '0px 0px -36px 0px',
      }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [revealed])

  return (
    <div
      ref={ref}
      className={`${revealed ? 'scroll-reveal-pop' : 'scroll-reveal-hidden'} ${className}`}
      style={revealed && delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  )
}
