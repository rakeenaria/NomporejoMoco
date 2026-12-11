import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'

interface LightPos {
  x: number
  y: number
}

function computeIdleLightPos(t: number): LightPos {
  return {
    x: 0.5 - Math.cos(t * 0.45) * 0.28 - Math.sin(t * 0.21) * 0.08,
    y: 0.5 - Math.cos(t * 0.34 + 0.3) * 0.26 - Math.sin(t * 0.19) * 0.07,
  }
}

function formatMapDropShadowFromLight(pos: LightPos): string {
  // Cast shadow strictly opposite to the current light position
  const rawNx = pos.x - 0.5
  const rawNy = pos.y - 0.5
  const rawDist = Math.hypot(rawNx, rawNy)
  const maxDist = 0.65
  const scale = rawDist > maxDist ? maxDist / rawDist : 1
  const nx = rawNx * scale
  const ny = rawNy * scale
  const dist = Math.min(rawDist, maxDist)

  const sx = -nx * 44
  const sy = -ny * 44
  const blur = 18 + dist * 16
  const alpha = 0.24 + dist * 0.14

  const nearX = sx * 0.42
  const nearY = sy * 0.42
  const nearBlur = Math.max(6, blur * 0.42)
  const nearAlpha = alpha * 0.56

  return `drop-shadow(${sx.toFixed(1)}px ${sy.toFixed(1)}px ${blur.toFixed(1)}px rgba(0, 23, 67, ${alpha.toFixed(3)})) drop-shadow(${nearX.toFixed(1)}px ${nearY.toFixed(1)}px ${nearBlur.toFixed(1)}px rgba(0, 23, 67, ${nearAlpha.toFixed(3)}))`
}

const INITIAL_LIGHT = computeIdleLightPos(0)

export function NomporejoMap() {
  const mapRef = useRef<HTMLDivElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [hovered, setHovered] = useState(false)

  const hoveredRef = useRef(false)
  const visibleRef = useRef(true)
  const mousePosRef = useRef<LightPos>({ ...INITIAL_LIGHT })
  const currentPosRef = useRef<LightPos>({ ...INITIAL_LIGHT })
  const driftTimeRef = useRef(0)

  useEffect(() => {
    const mapEl = mapRef.current
    if (!mapEl) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)

    let rafId = 0
    let lastNow = performance.now()

    const applyVisuals = (pos: LightPos) => {
      if (mapRef.current) {
        mapRef.current.style.setProperty('--mx', `${(pos.x * 100).toFixed(2)}%`)
        mapRef.current.style.setProperty('--my', `${(pos.y * 100).toFixed(2)}%`)
      }
      if (imgRef.current) {
        imgRef.current.style.filter = formatMapDropShadowFromLight(pos)
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000))
      lastNow = now

      if (visibleRef.current) {
        if (!hoveredRef.current && !reducedMotion) {
          driftTimeRef.current += dt
        }

        const target = hoveredRef.current
          ? mousePosRef.current
          : computeIdleLightPos(driftTimeRef.current)

        const speed = hoveredRef.current ? 7.5 : 2.6
        const blend = reducedMotion ? 1 : 1 - Math.exp(-speed * dt)

        const curr = currentPosRef.current
        curr.x += (target.x - curr.x) * blend
        curr.y += (target.y - curr.y) * blend

        applyVisuals(curr)
      }

      rafId = window.requestAnimationFrame(tick)
    }

    let observer: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          visibleRef.current = entries.some((e) => e.isIntersecting)
          if (visibleRef.current) {
            lastNow = performance.now()
          }
        },
        { threshold: 0.01 }
      )
      observer.observe(mapEl)
    }

    applyVisuals(currentPosRef.current)
    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      observer?.disconnect()
    }
  }, [])

  const updateMouseTarget = (e: MouseEvent<HTMLDivElement>) => {
    const el = mapRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    // Allow light target slightly outside the map bounds so hovering the surrounding box illuminates the nearest map edge
    mousePosRef.current = {
      x: Math.max(-0.15, Math.min(1.15, (e.clientX - rect.left) / rect.width)),
      y: Math.max(-0.15, Math.min(1.15, (e.clientY - rect.top) / rect.height)),
    }
  }

  return (
    <div
      ref={mapRef}
      className="relative w-full max-w-[300px] sm:max-w-[340px] lg:max-w-[360px] select-none"
      style={
        {
          '--mx': `${(INITIAL_LIGHT.x * 100).toFixed(2)}%`,
          '--my': `${(INITIAL_LIGHT.y * 100).toFixed(2)}%`,
        } as CSSProperties
      }
    >
      {/* Expanded rectangular hover detection zone around the map */}
      <div
        aria-hidden="true"
        onMouseEnter={(e) => {
          updateMouseTarget(e)
          hoveredRef.current = true
          setHovered(true)
        }}
        onMouseMove={updateMouseTarget}
        onMouseLeave={() => {
          hoveredRef.current = false
          setHovered(false)
        }}
        className="absolute -inset-x-4 -inset-y-10 sm:-inset-12 lg:-inset-14 z-30"
      />

      {/* Base deep-navy map silhouette with dynamic light-opposing drop shadow */}
      <img
        ref={imgRef}
        src="/map%20nomporejo.png"
        alt="Peta Wilayah Kalurahan Nomporejo"
        loading="lazy"
        draggable={false}
        className="relative z-10 block w-full h-auto object-contain"
        style={{
          filter: formatMapDropShadowFromLight(INITIAL_LIGHT),
          willChange: 'filter',
        }}
      />

      {/* Masked illuminated spotlight — drifts slowly when idle, glides smoothly to mouse on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
        style={{
          opacity: hovered ? 1 : 0.62,
          WebkitMaskImage: "url('/map%20nomporejo.png')",
          maskImage: "url('/map%20nomporejo.png')",
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          background:
            'radial-gradient(circle 135px at var(--mx) var(--my), rgba(106, 190, 253, 0.9) 0%, rgba(56, 189, 248, 0.58) 32%, rgba(0, 119, 215, 0.28) 60%, transparent 84%)',
        }}
      />
    </div>
  )
}
