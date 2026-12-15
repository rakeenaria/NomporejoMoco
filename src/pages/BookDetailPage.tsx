import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  Edit3,
  HandHelping,
  Hash,
  Layers,
  MapPin,
  RefreshCw,
  Tag,
  User,
} from 'lucide-react'
import { FeaturedBookCard } from '../components/FeaturedBookCard'
import { HeroBook3D } from '../components/HeroBook3D'
import { BookStatusBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useBookTransition } from '../context/BookTransitionContext'
import { cachedQuery } from '../lib/queryCache'
import { getBookById, getRelatedBooks, getSettings } from '../services/libraryService'
import type { Book, LibrarySettings } from '../types/library'
import { buildBookSlug, getBookDetailPath, parseBookIdFromSlug } from '../utils/formatters'
import { resolveAbsoluteUrl, usePageSeo, type PageSeoOptions } from '../utils/seo'

interface BookDetailLocationState {
  book?: Book
  fromBookTransition?: boolean
}

export function BookDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { admin } = useAuth()
  const {
    isBookHiddenForTransition,
    isBookPausedForTransition,
    registerTargetElement,
  } = useBookTransition()
  const numericId = parseBookIdFromSlug(slug)

  const routeState = location.state as BookDetailLocationState | null
  const preloadedBook =
    routeState?.book && routeState.book.id === numericId ? routeState.book : null

  const bookAnchorRef = useRef<HTMLDivElement | null>(null)
  const [book, setBook] = useState<Book | null>(preloadedBook)
  const [related, setRelated] = useState<Book[]>([])
  const [relatedLoaded, setRelatedLoaded] = useState(false)
  const [settings, setSettings] = useState<LibrarySettings | null>(null)
  const [loading, setLoading] = useState(!preloadedBook)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  const activeBook = book?.id === numericId ? book : preloadedBook
  const activeBookId = activeBook?.id ?? null
  const isBookHidden = activeBookId ? isBookHiddenForTransition(activeBookId) : false
  const isBookPaused = activeBookId ? isBookPausedForTransition(activeBookId) : false
  const heroBooks = useMemo(() => (activeBook ? [activeBook] : []), [activeBook])

  const pageSeo = useMemo<PageSeoOptions>(() => {
    if (activeBook) {
      const detailPath = getBookDetailPath(activeBook)
      const authorPart = activeBook.author ? ` karya ${activeBook.author}` : ''
      const yearPart = activeBook.published_year ? ` (${activeBook.published_year})` : ''
      const summary = activeBook.description?.trim()
        ? `${activeBook.title}${authorPart}. ${activeBook.description.trim()}`
        : `${activeBook.title}${authorPart}${yearPart}. Kategori ${activeBook.category}, lokasi ${activeBook.shelf_code} Perpustakaan Desa Nomporejo (Nomporejo Moco).`
      const description = summary.length > 160 ? `${summary.slice(0, 157).trimEnd()}...` : summary

      return {
        title: `${activeBook.title} — Nomporejo Moco`,
        description,
        path: detailPath,
        image: activeBook.cover_url,
        type: 'book',
        robots: 'index, follow',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Book',
          name: activeBook.title,
          author: activeBook.author ? { '@type': 'Person', name: activeBook.author } : undefined,
          publisher: activeBook.publisher
            ? { '@type': 'Organization', name: activeBook.publisher }
            : undefined,
          datePublished: activeBook.published_year ? String(activeBook.published_year) : undefined,
          genre: activeBook.category,
          description: activeBook.description || description,
          image: resolveAbsoluteUrl(activeBook.cover_url),
          url: resolveAbsoluteUrl(detailPath),
          inLanguage: 'id',
        },
      }
    }

    if (!loading) {
      return {
        title: loadFailed
          ? 'Data Buku Gagal Dimuat — Nomporejo Moco'
          : 'Buku Tidak Ditemukan — Nomporejo Moco',
        path: location.pathname,
        robots: 'noindex, nofollow',
      }
    }

    return {
      path: location.pathname,
    }
  }, [activeBook, loading, loadFailed, location.pathname])

  usePageSeo(pageSeo)

  // Snap scroll to top once per book navigation before paint
  useLayoutEffect(() => {
    if (!numericId) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [numericId])

  // Register live 3D anchor DOM element for the Home -> Detail flight transition
  useLayoutEffect(() => {
    if (!activeBookId || !isBookPaused || !bookAnchorRef.current) return
    registerTargetElement(activeBookId, bookAnchorRef.current)
  }, [activeBookId, isBookPaused, registerTargetElement])

  useEffect(() => {
    if (!numericId) {
      setBook(null)
      setRelated([])
      setRelatedLoaded(true)
      setLoading(false)
      return
    }

    let cancelled = false
    const hasPreloaded = Boolean(preloadedBook && preloadedBook.id === numericId)
    if (hasPreloaded && preloadedBook) {
      setBook(preloadedBook)
      setLoading(false)
    } else {
      setLoading(true)
      setBook(null)
    }
    setRelated([])
    setRelatedLoaded(false)
    setLoadFailed(false)

    // Cached, so going back and forth between books doesn't refetch the same data.
    Promise.all([
      cachedQuery(`book:${numericId}`, () => getBookById(numericId)),
      cachedQuery('settings', getSettings),
    ])
      .then(async ([found, cfg]) => {
        if (cancelled) return
        setBook(found)
        setSettings(cfg)
        if (found) {
          const rel = await cachedQuery(`related:${found.category}:${found.id}`, () =>
            getRelatedBooks(found.category, found.id)
          ).catch(() => []) // related books are optional; just hide the section
          if (!cancelled) setRelated(rel)
        }
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })
      .finally(() => {
        if (!cancelled) {
          setRelatedLoaded(true)
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [numericId, preloadedBook, reloadToken])

  useEffect(() => {
    if (!activeBook || activeBook.id !== numericId) return
    const canonicalSlug = buildBookSlug(activeBook)
    if (slug !== canonicalSlug) {
      navigate(getBookDetailPath(activeBook), { replace: true, state: location.state })
    }
  }, [activeBook, numericId, slug, navigate, location.state])

  if (loading && !activeBook) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] py-12 px-4">
        <div className="mx-auto max-w-5xl rounded-3xl bg-white p-8 shadow-card animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="aspect-[3/4] rounded-2xl bg-slate-200" />
            <div className="md:col-span-2 space-y-4">
              <div className="h-8 w-3/4 rounded bg-slate-200" />
              <div className="h-4 w-1/3 rounded bg-slate-100" />
              <div className="h-24 w-full rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!activeBook) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 text-center shadow-card">
          <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            {loadFailed ? 'Data buku gagal dimuat' : 'Buku tidak ditemukan'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {loadFailed
              ? 'Koneksi ke server sedang bermasalah. Periksa koneksi internet Anda, lalu coba lagi.'
              : 'Data buku yang Anda cari mungkin telah dihapus atau tautan buku tidak valid.'}
          </p>
          {loadFailed && (
            <button
              type="button"
              onClick={() => setReloadToken((n) => n + 1)}
              className="mt-6 mr-2 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#001743] shadow-pill hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Coba Lagi
            </button>
          )}
          <Link
            to="/#katalog"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#001743] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C]"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4]">
      {/* Simple Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-5xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 justify-self-start py-2 text-sm font-semibold text-slate-700 hover:text-[#001743] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            {/* Very narrow phones show only the arrow so the logo stays centered */}
            <span className="max-[359px]:sr-only">Kembali</span>
          </button>

          <Link to="/" className="flex items-center gap-2 sm:gap-2.5">
            <img src="/images/logo.png" alt="Logo" className="h-7 w-7 sm:h-8 sm:w-8 object-contain" />
            <span className="whitespace-nowrap font-bold text-[#001743] text-sm sm:text-base">Nomporejo Moco</span>
          </Link>

          <Link
            to="/#katalog"
            className="justify-self-end py-2 text-sm font-semibold text-[#0077D7] hover:text-[#001743] transition-colors"
          >
            Katalog
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {/* Main Book Detail Section (transparent on paper canvas, no card border) */}
        <section className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            {/* Interactive 3D Hero Book Display */}
            <div className="md:col-span-5 flex items-center justify-center">
              <HeroBook3D
                books={heroBooks}
                variant="detail"
                showControls={false}
                hideBook={isBookHidden}
                pauseAnimation={isBookPaused}
                bookAnchorRef={bookAnchorRef}
              />
            </div>

            {/* Info */}
            <div
              key={activeBook.id}
              className="detail-content-enter md:col-span-7 flex flex-col"
              style={
                routeState?.fromBookTransition
                  ? { animationDelay: '110ms' }
                  : undefined
              }
            >
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-[#001743]">
                {activeBook.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-3 py-0.5 text-xs font-semibold text-[#0077D7] shadow-pill">
                  <Tag className="h-3 w-3" />
                  {activeBook.category}
                </span>
                <BookStatusBadge status={activeBook.status} />
              </div>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600">
                {activeBook.description ||
                  'Koleksi Bahan Bacaan Bermutu bantuan Perpustakaan Nasional RI Tahun 2024 yang tersedia di Perpustakaan Desa Nomporejo.'}
              </p>

              {/* Metadata Grid */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-lg bg-white p-5 shadow-card">
                <div className="flex items-start gap-3">
                  <Hash className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      No. Inventaris
                    </p>
                    <p className="text-sm font-bold text-slate-900 font-mono">
                      {activeBook.inventory_no}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Penulis
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{activeBook.author}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Penerbit
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{activeBook.publisher}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Tahun Terbit
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {activeBook.published_year}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Layers className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Lokasi Rak / Kardus
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {activeBook.shelf_code} ({activeBook.box_group})
                    </p>
                  </div>
                </div>
              </div>

              {/* Action / Borrowing Info */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                {admin ? (
                  <>
                    <Link
                      to={`/admin/buku/${activeBook.id}/edit`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#001743] px-5 py-3 text-sm font-semibold text-white shadow-pill hover:bg-[#0A255C] transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit
                    </Link>
                    {activeBook.status === 'available' && (
                      <Link
                        to={`/admin/peminjaman?bookId=${activeBook.id}`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-50 px-5 py-3 text-sm font-semibold text-[#0077D7] shadow-pill hover:bg-blue-100 transition-colors"
                      >
                        <HandHelping className="h-4 w-4" />
                        Catat Peminjaman
                      </Link>
                    )}
                  </>
                ) : (
                  <div className="w-full rounded-lg bg-blue-50/80 p-4 text-sm text-slate-700 shadow-card">
                    <p className="font-bold text-[#001743]">
                      {activeBook.status === 'available'
                        ? 'Buku ini tersedia untuk dipinjam'
                        : 'Buku ini sedang dipinjam.'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#0077D7]" />
                        Ambil di <strong>{activeBook.shelf_code}</strong> ({activeBook.box_group})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#0077D7]" />
                        {settings?.open_hours || 'Senin – Sabtu, 08.00 – 15.00 WIB'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* Related Books — full-width white section anchored to the bottom */}
        {(!relatedLoaded || related.length > 0) && (
          <section className="mt-auto border-t border-slate-200 bg-white">
            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#001743] mb-6">
                Buku Lain di Kategori {activeBook.category}
              </h2>
              {relatedLoaded ? (
                <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
                  {related.map((item) => (
                    <FeaturedBookCard key={item.id} book={item} />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4 animate-pulse">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex flex-col">
                      <div className="aspect-[3/4] w-full rounded-r-xl rounded-l-[4px] bg-slate-200/80" />
                      <div className="mt-3.5 h-4 w-4/5 rounded bg-slate-200/80" />
                      <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
