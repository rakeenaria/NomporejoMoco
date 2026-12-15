import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  LayoutGrid,
  List,
  LogIn,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react'
import { BookCover } from '../components/BookCover'
import { FeaturedBookCard } from '../components/FeaturedBookCard'
import { HeroBook3D } from '../components/HeroBook3D'
import { NomporejoMap } from '../components/NomporejoMap'
import { Pagination } from '../components/Pagination'
import { ScrollReveal } from '../components/ScrollReveal'
import SideRays from '../components/SideRays'
import { BookStatusBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useBookTransition } from '../context/BookTransitionContext'
import { useCachedQuery } from '../lib/queryCache'
import {
  getBooks,
  getFeaturedBooks,
  getLibraryStats,
  getSettings,
} from '../services/libraryService'
import {
  BOOK_CATEGORIES,
  SHELF_OPTIONS,
  type Book,
  type BookFilters,
  type BookSortOption,
  type BookStatus,
} from '../types/library'
import { getBookDetailPath } from '../utils/formatters'
import { usePageSeo } from '../utils/seo'

const CATALOG_PAGE_SIZE = 20

function getFeaturedPerView(width: number): number {
  if (width >= 1024) return 5
  if (width >= 640) return 3
  return 2
}

export function PublicCatalogPage() {
  usePageSeo({})
  const { admin } = useAuth()
  const { startBookTransition } = useBookTransition()
  const location = useLocation()
  const catalogRef = useRef<HTMLElement | null>(null)
  const handledHashKeyRef = useRef<string | null>(null)

  const [featuredPerView, setFeaturedPerView] = useState(() =>
    typeof window !== 'undefined' ? getFeaturedPerView(window.innerWidth) : 5
  )
  const [featuredSlide, setFeaturedSlide] = useState(0)
  const [slideDir, setSlideDir] = useState<'next' | 'prev' | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [shelfCode, setShelfCode] = useState('all')
  const [status, setStatus] = useState<'all' | BookStatus>('all')
  const [sort, setSort] = useState<BookSortOption>('id_asc')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [page, setPage] = useState(1)

  // Cached queries: when returning to this page (e.g. Back from a book detail) the data
  // from the previous visit is shown immediately instead of reloading everything.
  const catalogFilters: BookFilters = {
    search: debouncedSearch,
    category,
    shelf_code: shelfCode,
    status,
    sort,
    page,
    pageSize: CATALOG_PAGE_SIZE,
  }
  const booksQuery = useCachedQuery(`books:${JSON.stringify(catalogFilters)}`, () =>
    getBooks(catalogFilters)
  )
  const statsQuery = useCachedQuery('stats:public', () => getLibraryStats(false))
  const featuredQuery = useCachedQuery('featured', getFeaturedBooks)
  const settingsQuery = useCachedQuery('settings', getSettings)

  const books = booksQuery.data?.items ?? []
  const totalBooks = booksQuery.data?.total ?? 0
  const totalPages = booksQuery.data?.totalPages ?? 1
  const loadingBooks = booksQuery.loading
  const featured = featuredQuery.data ?? []
  const stats = statsQuery.data ?? null
  const settings = settingsQuery.data ?? null
  const metadataLoaded = !statsQuery.loading && !featuredQuery.loading && !settingsQuery.loading

  const retryAllQueries = () => {
    for (const query of [booksQuery, statsQuery, featuredQuery, settingsQuery]) query.retry()
  }

  // Debounce search query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Smoothly scroll to hash target (e.g. /#katalog from BookDetailPage navbar) once sections mount
  useEffect(() => {
    if (!location.hash || !metadataLoaded) return
    const hashKey = `${location.key}:${location.hash}`
    if (handledHashKeyRef.current === hashKey) return

    const targetId = location.hash.slice(1)
    const targetEl = document.getElementById(targetId)
    if (!targetEl) return

    handledHashKeyRef.current = hashKey
    const rafId = window.requestAnimationFrame(() => {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [location.hash, location.key, metadataLoaded])

  const hasActiveFilter =
    Boolean(debouncedSearch) || category !== 'all' || shelfCode !== 'all' || status !== 'all'

  const resetFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setCategory('all')
    setShelfCode('all')
    setStatus('all')
    setSort('id_asc')
    setPage(1)
  }

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleListBookClick = (e: MouseEvent<HTMLAnchorElement>, book: Book) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const coverEl =
      e.currentTarget.closest('tr')?.querySelector<HTMLElement>('[data-book-cover]') ?? null
    startBookTransition(book, coverEl)
  }

  const categoryCountMap = new Map(stats?.categories.map((c) => [c.name, c.count]) || [])
  const heroBooks = featured.slice(0, 5)
  const featuredShowcase = featured.slice(0, 10)
  const totalFeaturedSlides = Math.max(1, Math.ceil(featuredShowcase.length / featuredPerView))
  const safeFeaturedSlide = Math.min(featuredSlide, totalFeaturedSlides - 1)
  const featuredStartIndex = Math.min(
    safeFeaturedSlide * featuredPerView,
    Math.max(0, featuredShowcase.length - featuredPerView)
  )
  const visibleFeaturedBooks = featuredShowcase.slice(
    featuredStartIndex,
    featuredStartIndex + featuredPerView
  )

  useEffect(() => {
    const handleResize = () => {
      setFeaturedPerView(getFeaturedPerView(window.innerWidth))
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handleFeaturedStep = (direction: 'prev' | 'next') => {
    setSlideDir(direction)
    setFeaturedSlide((prev) => {
      const clamped = Math.min(prev, totalFeaturedSlides - 1)
      if (direction === 'prev') return Math.max(0, clamped - 1)
      return Math.min(totalFeaturedSlides - 1, clamped + 1)
    })
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-slate-900">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/images/logo.png"
              alt="Logo Nomporejo Moco"
              className="h-9 w-9 object-contain"
            />
            <div>
              <span className="block text-base font-extrabold tracking-tight text-[#001743]">
                {settings?.village_name || 'Nomporejo Moco'}
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500">
                {settings?.library_name || 'Perpustakaan Desa Nomporejo'}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#unggulan" className="hover:text-[#001743] transition-colors">
              Unggulan
            </a>
            <a href="#katalog" className="hover:text-[#001743] transition-colors">
              Katalog
            </a>
            <a href="#tentang" className="hover:text-[#001743] transition-colors">
              Tentang
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {admin ? (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-xl bg-[#001743] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A255C] transition-colors shadow-xs"
              >
                <ShieldCheck className="h-4 w-4" />
                Panel Admin
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#001743] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A255C] transition-colors shadow-xs"
              >
                <LogIn className="h-4 w-4" />
                Masuk Admin
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="relative flex min-h-[64svh] lg:min-h-[66vh] flex-col overflow-hidden bg-[#001743] text-white">
        {/* WebGL Volumetric Side Rays */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <SideRays
            rayColor1="#FFC46B"
            rayColor2="#96c8ff"
            blend={0.62}
            origin="top-right"
            speed={2.5}
            intensity={2}
            spread={2}
            density={5}
            followMouse
          />
        </div>
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-9 lg:px-8 lg:py-8">
          <div className="my-auto grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Left Column: Headline & Pill Search */}
            <div className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left">
              <h1 className="font-display text-[clamp(2.25rem,9.8vw,3rem)] font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] leading-[1.15]">
                <span className="block">Jendela Literasi</span>
                <span className="block">&amp; Katalog Digital</span>
                <span className="block">
                  <a
                    href="#tentang"
                    title="Lihat tentang Desa Nomporejo"
                    className="inline-block text-[#0077D7] transition-colors  decoration-2 cursor-pointer"
                  >
                    Desa Nomporejo
                  </a>
                </span>
              </h1>

              {/* Hero Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  scrollToCatalog()
                }}
                className="mt-8 flex w-full max-w-lg items-center gap-1.5 rounded-full bg-white p-1 pl-3.5 shadow-lg focus-within:ring-2 focus-within:ring-sky-400"
              >
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari judul buku, nomor inventaris, atau topik..."
                  className="h-8.5 min-w-0 flex-1 bg-transparent px-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="h-8.5 shrink-0 rounded-full bg-[#0077D7] px-5 text-xs sm:text-sm font-medium text-white hover:bg-[#0066BD] transition-colors cursor-pointer"
                >
                  Cari
                </button>
              </form>

              {/* Inline Stats Summary */}
              <p className="mt-4 lg:pl-1 text-xs sm:text-sm text-blue-100/75">
                <span className="font-semibold text-white">
                  {(stats?.totalBooks ?? 1000).toLocaleString('id-ID')}
                </span>{' '}
                koleksi buku,{' '}
                <span className="font-semibold text-white">
                  {(stats?.availableBooks ?? 990).toLocaleString('id-ID')}
                </span>{' '}
                buku tersedia,{' '}
                <span className="font-semibold text-white">
                  {stats?.categories.length ?? 7}
                </span>{' '}
                kategori bacaan
              </p>
            </div>

            {/* Right Column: Interactive 3D Rotatable Book */}
            <div className="order-first flex justify-center lg:order-0 lg:col-span-5">
              <HeroBook3D books={heroBooks} />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Books Section — 10 Books Button-Controlled Slider (No Overflow Clipping) */}
      {featuredShowcase.length > 0 && (
        <section id="unggulan" className="scroll-mt-16 mx-auto w-full max-w-7xl px-4 pt-9 sm:px-6 lg:px-8">
          <ScrollReveal className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0077D7]">
                Pilihan Pustakawan
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#001743]">
                Koleksi Unggulan Desa Nomporejo
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-block mr-1 text-xs font-mono font-medium text-slate-400">
                {safeFeaturedSlide + 1} / {totalFeaturedSlides}
              </span>
              <button
                type="button"
                onClick={() => handleFeaturedStep('prev')}
                disabled={safeFeaturedSlide === 0}
                aria-label="Koleksi unggulan sebelumnya"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#001743] shadow-pill transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleFeaturedStep('next')}
                disabled={safeFeaturedSlide >= totalFeaturedSlides - 1}
                aria-label="Koleksi unggulan berikutnya"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#001743] shadow-pill transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </ScrollReveal>

          <div
            key={`${safeFeaturedSlide}-${featuredPerView}`}
            className={`grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 ${
              slideDir === 'next'
                ? 'featured-slide-next'
                : slideDir === 'prev'
                  ? 'featured-slide-prev'
                  : ''
            }`}
          >
            {visibleFeaturedBooks.map((book, idx) =>
              slideDir ? (
                <FeaturedBookCard key={book.id} book={book} interactive3D />
              ) : (
                <ScrollReveal key={book.id} delayMs={idx * 55} className="flex flex-col">
                  <FeaturedBookCard book={book} interactive3D className="flex-1" />
                </ScrollReveal>
              )
            )}
          </div>
        </section>
      )}

      {/* Main Catalog Explorer */}
      <section
        id="katalog"
        ref={catalogRef}
        className="scroll-mt-16 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex-1"
      >
        <ScrollReveal className="flex items-end justify-between gap-4 mb-6">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0077D7]">
              Eksplorasi Inventaris
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#001743]">
              Katalog Buku Lengkap
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Mode tampilan katalog"
              className="relative inline-grid grid-cols-2 rounded-full bg-white p-1 shadow-card"
            >
              {/* Animated sliding active pill */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#001743] shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  viewMode === 'list' ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <button
                type="button"
                aria-label="Tampilan Grid"
                title="Tampilan Grid"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`relative z-10 inline-flex h-8 w-9 items-center justify-center rounded-full cursor-pointer transition-colors duration-200 ${
                  viewMode === 'grid'
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Tampilan Daftar"
                title="Tampilan Daftar"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`relative z-10 inline-flex h-8 w-9 items-center justify-center rounded-full cursor-pointer transition-colors duration-200 ${
                  viewMode === 'list'
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Filter Toolbar — Max 2 rows on mobile/tablet, 1 row on desktop */}
        <ScrollReveal delayMs={70} className="mb-0.5 rounded-md bg-white px-2.5 sm:px-3 py-2.5 shadow-card">
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
            <div className="flex items-center gap-1.5 lg:col-span-5">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Filter judul, penulis, atau No. Inventaris..."
                  className="h-8.5 w-full rounded-full border border-slate-200 bg-slate-50/70 pl-8.5 pr-7 text-xs sm:text-[13px] focus:border-[#0077D7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex lg:hidden h-8.5 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  title="Reset semua filter"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="grid grid-cols-[0.88fr_1.08fr_1.18fr] gap-1.5 sm:gap-2 lg:contents">
              <div className="min-w-0 lg:col-span-2">
                <select
                  value={shelfCode}
                  onChange={(e) => {
                    setShelfCode(e.target.value)
                    setPage(1)
                  }}
                  aria-label="Filter rak"
                  className="h-8.5 w-full min-w-0 truncate rounded-full border border-slate-200 bg-white px-1.5 sm:px-2.5 text-[11px] sm:text-xs lg:text-[13px] text-slate-700 focus:border-[#0077D7] focus:outline-none"
                >
                  <option value="all">Semua Rak</option>
                  {SHELF_OPTIONS.map((s) => (
                    <option key={s.shelf_code} value={s.shelf_code}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0 lg:col-span-2">
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as 'all' | BookStatus)
                    setPage(1)
                  }}
                  aria-label="Filter status ketersediaan"
                  className="h-8.5 w-full min-w-0 truncate rounded-full border border-slate-200 bg-white px-1.5 sm:px-2.5 text-[11px] sm:text-xs lg:text-[13px] text-slate-700 focus:border-[#0077D7] focus:outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="available">Tersedia</option>
                  <option value="borrowed">Sedang Dipinjam</option>
                </select>
              </div>

              <div className="min-w-0 lg:col-span-3 flex gap-2">
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as BookSortOption)
                    setPage(1)
                  }}
                  aria-label="Urutkan buku"
                  className="h-8.5 w-full min-w-0 flex-1 truncate rounded-full border border-slate-200 bg-white px-1.5 sm:px-2.5 text-[11px] sm:text-xs lg:text-[13px] text-slate-700 focus:border-[#0077D7] focus:outline-none"
                >
                  <option value="id_asc">Urut: No. Inventaris</option>
                  <option value="title_asc">Urut: Judul A – Z</option>
                  <option value="title_desc">Urut: Judul Z – A</option>
                  <option value="newest">Urut: Terbaru Ditambahkan</option>
                </select>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="hidden lg:inline-flex h-8.5 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    title="Reset semua filter"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Category Filter Tabs — Always 1 Single Row */}
        <ScrollReveal delayMs={130}>
          <div className="no-scrollbar -mx-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3 pt-2.5 pb-4 mb-3">
          <button
            type="button"
            onClick={() => {
              setCategory('all')
              setPage(1)
            }}
            className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
              category === 'all'
                ? 'bg-[#001743] text-white shadow-pill-active'
                : 'bg-white text-slate-700 shadow-pill hover:bg-slate-50'
            }`}
          >
            Semua ({(stats?.totalBooks ?? 1000).toLocaleString('id-ID')})
          </button>
          {BOOK_CATEGORIES.map((cat) => {
            const count = categoryCountMap.get(cat) ?? 0
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat)
                  setPage(1)
                }}
                className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  category === cat
                    ? 'bg-[#001743] text-white shadow-pill-active'
                    : 'bg-white text-slate-700 shadow-pill hover:bg-slate-50'
                }`}
              >
                {cat} {count > 0 ? `(${count})` : ''}
              </button>
            )
          })}
          </div>
        </ScrollReveal>

        {/* Book Listing */}
        {loadingBooks ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-[3/4] rounded-r-xl rounded-l-[4px] bg-slate-200" />
                <div className="mt-3.5 h-4 w-4/5 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-3/5 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : booksQuery.error ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center shadow-card">
            <WifiOff className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-lg font-bold text-slate-900">Katalog gagal dimuat</h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Koneksi ke server sedang bermasalah. Periksa koneksi internet Anda, lalu coba lagi.
            </p>
            <button
              type="button"
              onClick={retryAllQueries}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#001743] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Coba Lagi
            </button>
          </div>
        ) : books.length === 0 ? (
          <ScrollReveal className="rounded-2xl bg-white px-6 py-16 text-center shadow-card">
            <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-lg font-bold text-slate-900">Buku tidak ditemukan</h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Tidak ada koleksi yang cocok dengan kata kunci atau filter yang dipilih. Coba ubah
              kata kunci atau reset filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#001743] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C] cursor-pointer"
            >
              Reset Filter Pencarian
            </button>
          </ScrollReveal>
        ) : viewMode === 'grid' ? (
          <div
            key="view-grid"
            className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          >
            {books.map((book, idx) => (
              <ScrollReveal key={book.id} delayMs={(idx % 5) * 45} className="flex flex-col">
                <FeaturedBookCard book={book} className="flex-1" />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <ScrollReveal
            key="view-list"
            className="overflow-hidden rounded-2xl bg-white shadow-card"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Buku</th>
                    <th className="px-4 py-3.5">No. Inventaris</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5">Lokasi Rak</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {books.map((book) => (
                    <tr key={book.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div data-book-cover className="h-12 w-9 shrink-0">
                            <BookCover
                              book={book}
                              size="sm"
                              className="h-full w-full rounded"
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={getBookDetailPath(book)}
                              onClick={(e) => handleListBookClick(e, book)}
                              className="font-semibold text-slate-900 hover:text-[#0077D7] line-clamp-1"
                            >
                              {book.title}
                            </Link>
                            <p className="text-xs text-slate-500 truncate">{book.publisher}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {book.inventory_no}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {book.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {book.shelf_code} ({book.box_group})
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <BookStatusBadge status={book.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Link
                          to={getBookDetailPath(book)}
                          onClick={(e) => handleListBookClick(e, book)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#001743] shadow-pill hover:bg-slate-50 transition-colors"
                        >
                          Detail
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollReveal>
        )}

        {/* Pagination */}
        <ScrollReveal delayMs={60} className="mt-8">
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalBooks}
            pageSize={CATALOG_PAGE_SIZE}
            onPageChange={(next) => {
              setPage(next)
              scrollToCatalog()
            }}
          />
        </ScrollReveal>
      </section>

      {/* About Section */}
      <section id="tentang" className="scroll-mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <ScrollReveal className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0077D7]">
                Latar Belakang &amp; Pengembangan
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#001743]">
                Tentang Nomporejo Moco
              </h2>
              <div className="mt-3.5 space-y-3 text-sm sm:text-base leading-relaxed text-slate-600 text-justify">
                <p>
                  Gagasan <strong>Nomporejo Moco</strong> berangkat dari permasalahan nyata yang
                  ditemukan saat KKN di Desa Nomporejo. Desa ini sebenarnya telah memiliki
                  perpustakaan dengan ribuan koleksi buku, namun sebagian koleksi belum
                  terdokumentasi dengan rapi dan belum tersedia sistem peminjaman. Akibatnya,
                  perpustakaan belum dapat beroperasi secara optimal dan koleksi yang ada sulit
                  dikelola. Dari permasalahan tersebut, sistem berbasis web ini dibuat untuk
                  membantu mengorganisasi koleksi serta menjadi fondasi perpustakaan desa yang
                  lebih fungsional.
                </p>
                <p>
                  Website ini merupakan hasil pengembangan ulang dari
                  proyek awal KKN tersebut dengan peningkatan menyeluruh pada sisi tampilan,
                  pengalaman pengguna, dan arsitektur sistem, mulai dari katalog publik interaktif
                  berisi 1.000 data koleksi asli bantuan Perpusnas RI, pencarian dan filter cepat,
                  sistem sirkulasi peminjaman warga, panel analitik pustakawan, hingga dukungan
                  integrasi database.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={130} className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="w-full max-w-[300px] sm:max-w-[340px] lg:max-w-[360px]">
                <NomporejoMap />
                <p className="relative z-10 mt-5 text-right text-[11px] font-medium tracking-wide text-slate-400">
                  *Peta Wilayah Kalurahan Nomporejo
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Footer & Informasi Layanan */}
      <footer className="bg-[#001743] text-blue-100/80">
        <ScrollReveal className="mx-auto flex flex-col justify-between gap-6 max-w-7xl px-4 py-9 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="flex items-center gap-4">
            <img
              src="/images/logo.png"
              alt="Logo"
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl  p-2 shadow-sm object-contain shrink-0"
            />
            <div>
              <span className="block text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {settings?.village_name || 'Nomporejo Moco'}
              </span>
              <span className="block text-xs sm:text-sm font-medium text-blue-200/80">
                {settings?.library_name || 'Perpustakaan Desa Nomporejo'}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 md:max-w-md">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Informasi Layanan
            </h3>
            <div className="flex items-start gap-2.5 text-xs text-blue-100/85">
              <MapPin className="h-4 w-4 text-white shrink-0 mt-0.5" />
              <span>{settings?.address || 'Balai Kalurahan Nomporejo, Galur, Kulon Progo'}</span>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-blue-100/85">
              <Clock className="h-4 w-4 text-white shrink-0 mt-0.5" />
              <span>{settings?.open_hours || 'Senin – Sabtu, 08.00 – 15.00 WIB'}</span>
            </div>
          </div>
        </ScrollReveal>
      </footer>
    </div>
  )
}
