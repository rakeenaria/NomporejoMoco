import { useEffect } from 'react'

export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://nomporejomoco.vercel.app'
).replace(/\/+$/, '')

export const DEFAULT_TITLE = 'Nomporejo Moco — Perpustakaan Desa Nomporejo, Galur, Kulon Progo'
export const DEFAULT_DESCRIPTION =
  'Nomporejo Moco (NomporejoMoco) — Katalog digital Perpustakaan Desa Nomporejo, Galur, Kulon Progo, berisi 1.000 koleksi buku bantuan Perpusnas RI 2024.'
export const DEFAULT_IMAGE = `${SITE_URL}/images/logo.png`

export interface PageSeoOptions {
  title?: string
  description?: string
  path?: string
  image?: string | null
  type?: 'website' | 'book'
  robots?: 'index, follow' | 'noindex, nofollow'
  jsonLd?: Record<string, unknown> | null
}

export function resolveAbsoluteUrl(pathOrUrl?: string | null): string {
  if (!pathOrUrl) return DEFAULT_IMAGE
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${SITE_URL}${normalizedPath}`
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

function upsertPageJsonLd(data: Record<string, unknown> | null | undefined): void {
  const existing = document.head.querySelector<HTMLScriptElement>('script[data-seo-jsonld="page"]')
  if (!data) {
    existing?.remove()
    return
  }

  const script = existing ?? document.createElement('script')
  script.type = 'application/ld+json'
  script.setAttribute('data-seo-jsonld', 'page')
  script.textContent = JSON.stringify(data)
  if (!existing) {
    document.head.appendChild(script)
  }
}

export function usePageSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  image,
  type = 'website',
  robots = 'index, follow',
  jsonLd = null,
}: PageSeoOptions): void {
  const jsonLdSerialized = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const canonicalUrl = resolveAbsoluteUrl(path)
    const imageUrl = resolveAbsoluteUrl(image)

    document.title = title
    upsertMeta('name', 'description', description)
    upsertMeta('name', 'robots', robots)
    upsertCanonical(canonicalUrl)

    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('property', 'og:image', imageUrl)

    upsertMeta('name', 'twitter:title', title)
    upsertMeta('name', 'twitter:description', description)
    upsertMeta('name', 'twitter:image', imageUrl)

    upsertPageJsonLd(jsonLdSerialized ? (JSON.parse(jsonLdSerialized) as Record<string, unknown>) : null)

    return () => {
      document.head.querySelector('script[data-seo-jsonld="page"]')?.remove()
    }
  }, [title, description, path, image, type, robots, jsonLdSerialized])
}
