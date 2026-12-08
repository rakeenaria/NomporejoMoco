import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  LayoutGrid,
  List,
  LogIn,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import { BookCover } from '../components/BookCover'
import { FeaturedBookCard } from '../components/FeaturedBookCard'
import { HeroBook3D } from '../components/HeroBook3D'
import { Pagination } from '../components/Pagination'
import { BookStatusBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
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
  type BookSortOption,
  type BookStatus,
  type LibrarySettings,
  type LibraryStats,
} from '../types/library'

function getFeaturedPerView(width: number): number {
  if (width >= 1024) return 5
  if (width >= 640) return 3
  return 2
}

export function PublicCatalogPage() {
  const { admin } = useAuth()
  const catalogRef = useRef<HTMLElement | null>(null)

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

  const [books, setBooks] = useState<Book[]>([])
  const [totalBooks, setTotalBooks] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loadingBooks, setLoadingBooks] = useState(true)

  const [featured, setFeatured] = useState<Book[]>([])
  const [stats, setStats] = useState<LibraryStats | null>(null)
  const [settings, setSettings] = useState<LibrarySettings | null>(null)

  // Debounce search query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Load initial metadata (stats, featured, settings)
  useEffect(() => {
    Promise.all([
      getLibraryStats(false),
      getFeaturedBooks(),
      getSettings(),
    ]).then(([statsRes, featuredRes, settingsRes]) => {
      setStats(statsRes)
      setFeatured(featuredRes)
      setSettings(settingsRes)
    })
  }, [])

  // Load paginated books
  useEffect(() => {
    let cancelled = false
    setLoadingBooks(true)
    getBooks({
      search: debouncedSearch,
      category,
      shelf_code: shelfCode,
      status,
      sort,
      page,
      pageSize: 20,
    })
      .then((res) => {
        if (cancelled) return
        setBooks(res.items)
        setTotalBooks(res.total)
        setTotalPages(res.totalPages)
      })
      .finally(() => {
        if (!cancelled) setLoadingBooks(false)
      })
    return () => {
      cancelled = true
    }
  }, [debouncedSearch, category, shelfCode, status, sort, page])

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
      <section className="relative flex min-h-[82svh] lg:min-h-[86vh] flex-col overflow-hidden bg-[#001743] text-white">
        {/* Subtle library pattern lines */}
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(circle at 15% 25%, #0077D7 0%, transparent 45%), radial-gradient(circle at 85% 70%, #D97706 0%, transparent 40%)',
          }}
        />
        <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
          <div className="my-auto grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Left Column: Headline & Pill Search */}
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] leading-[1.18]">
                <span className="block">Jendela Literasi</span>
                <span className="block">&amp; Katalog Digital</span>
                <span className="block text-sky-300">Desa Nomporejo</span>
              </h1>

              {/* Hero Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  scrollToCatalog()
                }}
                className="mt-7 flex max-w-lg items-center gap-1.5 rounded-full bg-white p-1 pl-3.5 shadow-md ring-1 ring-white/15 focus-within:ring-2 focus-within:ring-sky-400"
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
            </div>

            {/* Right Column: Interactive 3D Rotatable Book */}
            <div className="flex justify-center lg:col-span-5">
              <HeroBook3D books={heroBooks} />
            </div>
          </div>

          {/* Live Stats Strip */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 border-t border-white/15 pt-6">
            <div className="rounded-2xl bg-white/8 px-4 py-3.5 ring-1 ring-white/10">
              <p className="text-xs font-medium text-blue-200/80">Total Koleksi</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {(stats?.totalBooks ?? 1000).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-sky-300 mt-0.5">Judul Buku Asli</p>
            </div>
            <div className="rounded-2xl bg-white/8 px-4 py-3.5 ring-1 ring-white/10">
              <p className="text-xs font-medium text-blue-200/80">Tersedia di Rak</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-emerald-300">
                {(stats?.availableBooks ?? 990).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-blue-200/70 mt-0.5">Siap Dipinjam Warga</p>
            </div>
            <div className="rounded-2xl bg-white/8 px-4 py-3.5 ring-1 ring-white/10">
              <p className="text-xs font-medium text-blue-200/80">Kategori Bacaan</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {stats?.categories.length ?? 7}
              </p>
              <p className="text-[11px] text-blue-200/70 mt-0.5">Fabel, Sains, Budaya</p>
            </div>
            <div className="rounded-2xl bg-white/8 px-4 py-3.5 ring-1 ring-white/10">
              <p className="text-xs font-medium text-blue-200/80">Lokasi Rak</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-amber-300">
                {stats?.shelves.length ?? 3} Rak
              </p>
              <p className="text-[11px] text-blue-200/70 mt-0.5">Kardus 1–7 Perpusnas</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Books Section — 10 Books Button-Controlled Slider (No Overflow Clipping) */}
      {!hasActiveFilter && featuredShowcase.length > 0 && (
        <section id="unggulan" className="mx-auto w-full max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#001743] shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleFeaturedStep('next')}
                disabled={safeFeaturedSlide >= totalFeaturedSlides - 1}
                aria-label="Koleksi unggulan berikutnya"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#001743] shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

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
            {visibleFeaturedBooks.map((book) => (
              <FeaturedBookCard key={book.id} book={book} interactive3D />
            ))}
          </div>
        </section>
      )}

      {/* Main Catalog Explorer */}
      <section
        id="katalog"
        ref={catalogRef}
        className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex-1"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0077D7]">
              Eksplorasi Inventaris
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#001743]">
              Katalog Buku Lengkap
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#001743] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#001743] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Daftar
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Pills — Always 1 Single Row */}
        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 mb-4">
          <button
            type="button"
            onClick={() => {
              setCategory('all')
              setPage(1)
            }}
            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
              category === 'all'
                ? 'bg-[#001743] text-white shadow-xs'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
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
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  category === cat
                    ? 'bg-[#001743] text-white shadow-xs'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat} {count > 0 ? `(${count})` : ''}
              </button>
            )
          })}
        </div>

        {/* Filter Toolbar */}
        <div className="mb-6 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Filter judul, penulis, atau No. Inventaris..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-8 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="lg:col-span-2">
              <select
                value={shelfCode}
                onChange={(e) => {
                  setShelfCode(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter rak"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-[#0077D7] focus:outline-none"
              >
                <option value="all">Semua Rak</option>
                {SHELF_OPTIONS.map((s) => (
                  <option key={s.shelf_code} value={s.shelf_code}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as 'all' | BookStatus)
                  setPage(1)
                }}
                aria-label="Filter status ketersediaan"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-[#0077D7] focus:outline-none"
              >
                <option value="all">Semua Status</option>
                <option value="available">Tersedia</option>
                <option value="borrowed">Sedang Dipinjam</option>
              </select>
            </div>

            <div className="lg:col-span-3 flex gap-2">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as BookSortOption)
                  setPage(1)
                }}
                aria-label="Urutkan buku"
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-[#0077D7] focus:outline-none"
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
                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  title="Reset semua filter"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {hasActiveFilter && (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 pt-2.5 border-t border-slate-100">
              <Filter className="h-3.5 w-3.5 text-[#0077D7]" />
              <span>
                Ditemukan{' '}
                <strong className="text-slate-900">{totalBooks.toLocaleString('id-ID')}</strong>{' '}
                buku sesuai filter aktif.
              </span>
            </div>
          )}
        </div>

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
        ) : books.length === 0 ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200/80">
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
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {books.map((book) => (
              <FeaturedBookCard key={book.id} book={book} interactive3D={false} />
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/80">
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
                          <BookCover
                            book={book}
                            size="sm"
                            className="h-12 w-9 shrink-0 rounded"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/buku/${book.id}`}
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
                          to={`/buku/${book.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#001743] hover:bg-slate-50"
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
          </div>
        )}

        {/* Pagination */}
        <div className="mt-8">
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalBooks}
            pageSize={20}
            onPageChange={(next) => {
              setPage(next)
              scrollToCatalog()
            }}
          />
        </div>
      </section>

      {/* About & Library Service Info */}
      <section id="tentang" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0077D7]">
                Program Literasi Desa &amp; KKN
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#001743]">
                Tentang Perpustakaan Desa Nomporejo
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                <strong>Nomporejo Moco</strong> awalnya dibangun sebagai bagian dari program Kuliah
                Kerja Nyata (KKN) untuk mendigitalisasi inventaris{' '}
                <strong>1.000 buku Bahan Bacaan Bermutu bantuan Perpustakaan Nasional RI Tahun 2024</strong>.
                Kini sistem ini dikembangkan menjadi platform katalog publik &amp; manajemen
                sirkulasi modern agar warga desa, pelajar, dan pengurus perpustakaan dapat mencari
                serta mengelola koleksi buku secara mudah.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F8F7F4] p-6 ring-1 ring-slate-200/80 space-y-4">
              <h3 className="text-sm font-bold text-[#001743]">Informasi Layanan</h3>
              <div className="flex items-start gap-3 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-[#0077D7] shrink-0 mt-0.5" />
                <span>{settings?.address || 'Balai Kalurahan Nomporejo, Galur, Kulon Progo'}</span>
              </div>
              <div className="flex items-start gap-3 text-sm text-slate-600">
                <Clock className="h-4 w-4 text-[#0077D7] shrink-0 mt-0.5" />
                <span>{settings?.open_hours || 'Senin – Sabtu, 08.00 – 15.00 WIB'}</span>
              </div>
              <div className="flex items-start gap-3 text-sm text-slate-600">
                <BookMarked className="h-4 w-4 text-[#0077D7] shrink-0 mt-0.5" />
                <span>
                  Gratis untuk warga desa • Maksimal pinjam{' '}
                  <strong>{settings?.max_books_per_member ?? 3} buku</strong> selama{' '}
                  <strong>{settings?.max_loan_days ?? 7} hari</strong>.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#001743] text-blue-100/80">
        <div className="mx-auto flex flex-col sm:flex-row max-w-7xl items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8 text-xs">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo.png"
              alt="Logo"
              className="h-6 w-6 rounded bg-white p-0.5 object-contain"
            />
            <span className="font-semibold text-white">Nomporejo Moco</span>
            <span className="text-blue-300/60">•</span>
            <span>Perpustakaan Desa Nomporejo</span>
          </div>
          <p className="text-blue-200/70">
            Dibangun dengan React, Tailwind CSS &amp; Supabase PostgreSQL
          </p>
        </div>
      </footer>
    </div>
  )
}
