import { useRef, useState, type CSSProperties, type MouseEvent } from 'react'

export function NomporejoMap() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [hovered, setHovered] = useState(false)

  const updatePointer = (e: MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    el.style.setProperty('--mx', `${x.toFixed(1)}%`)
    el.style.setProperty('--my', `${y.toFixed(1)}%`)
  }

  return (
    <div
      ref={containerRef}
      onMouseEnter={(e) => {
        updatePointer(e)
        setHovered(true)
      }}
      onMouseMove={updatePointer}
      onMouseLeave={() => setHovered(false)}
      className="relative w-full max-w-[300px] sm:max-w-[340px] lg:max-w-[360px] select-none"
      style={
        {
          '--mx': '50%',
          '--my': '50%',
        } as CSSProperties
      }
    >
      {/* Base deep-navy map silhouette */}
      <img
        src="/map%20nomporejo.png"
        alt="Peta Wilayah Kalurahan Nomporejo"
        loading="lazy"
        draggable={false}
        className="relative z-10 block w-full h-auto object-contain"
      />

      {/* Masked illuminated spotlight — strictly confined inside the map shape */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
        style={{
          opacity: hovered ? 0.7 : 0,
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
