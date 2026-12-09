import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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
  Tag,
  User,
} from 'lucide-react'
import { BookCover } from '../components/BookCover'
import { BookStatusBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { getBookById, getRelatedBooks, getSettings } from '../services/libraryService'
import type { Book, LibrarySettings } from '../types/library'

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { admin } = useAuth()

  const [book, setBook] = useState<Book | null>(null)
  const [related, setRelated] = useState<Book[]>([])
  const [settings, setSettings] = useState<LibrarySettings | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const numericId = Number(id)
    if (!numericId || Number.isNaN(numericId)) {
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    Promise.all([getBookById(numericId), getSettings()])
      .then(async ([found, cfg]) => {
        if (cancelled) return
        setBook(found)
        setSettings(cfg)
        if (found) {
          const rel = await getRelatedBooks(found.category, found.id)
          if (!cancelled) setRelated(rel)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] py-12 px-4">
        <div className="mx-auto max-w-5xl rounded-3xl bg-white p-8 shadow-xs ring-1 ring-slate-200 animate-pulse">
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

  if (!book) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Buku tidak ditemukan</h1>
          <p className="mt-2 text-sm text-slate-500">
            Data buku yang Anda cari mungkin telah dihapus atau nomor ID tidak valid.
          </p>
          <Link
            to="/"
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
    <div className="min-h-screen bg-[#F8F7F4]">
      {/* Simple Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <img src="/images/logo.png" alt="Logo" className="h-8 w-8 object-contain" />
            <span className="font-bold text-[#001743] text-sm sm:text-base">Nomporejo Moco</span>
          </Link>

          {admin ? (
            <Link
              to={`/admin/buku/${book.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#001743] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0A255C]"
            >
              <Edit3 className="h-4 w-4" />
              Edit Buku
            </Link>
          ) : (
            <Link
              to="/"
              className="text-xs sm:text-sm font-semibold text-[#0077D7] hover:text-[#001743]"
            >
              Katalog
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Main Detail Card */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-xs ring-1 ring-slate-200/80">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            {/* Cover */}
            <div className="md:col-span-4">
              <div className="mx-auto max-w-[260px] md:max-w-none aspect-[3/4] rounded-2xl overflow-hidden shadow-md">
                <BookCover book={book} size="lg" className="h-full w-full" />
              </div>
            </div>

            {/* Info */}
            <div className="md:col-span-8 flex flex-col">
              <div className="flex flex-wrap items-center gap-2.5">
                <BookStatusBadge status={book.status} />
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-0.5 text-xs font-semibold text-[#0077D7]">
                  <Tag className="h-3 w-3" />
                  {book.category}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-mono font-medium text-slate-600">
                  {book.inventory_no}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-[#001743]">
                {book.title}
              </h1>

              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                {book.description ||
                  'Koleksi Bahan Bacaan Bermutu bantuan Perpustakaan Nasional RI Tahun 2024 yang tersedia di Perpustakaan Desa Nomporejo.'}
              </p>

              {/* Metadata Grid */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-2xl bg-[#F8F7F4] p-5 ring-1 ring-slate-200/70">
                <div className="flex items-start gap-3">
                  <Hash className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      No. Inventaris
                    </p>
                    <p className="text-sm font-bold text-slate-900 font-mono">
                      {book.inventory_no}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Penulis
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{book.author}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Penerbit
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{book.publisher}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Tahun Terbit
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{book.published_year}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Layers className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Lokasi Rak / Kardus
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {book.shelf_code} ({book.box_group})
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <BookOpen className="h-4 w-4 text-[#0077D7] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Jumlah Eksemplar
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {book.quantity} Eksemplar
                    </p>
                  </div>
                </div>
              </div>

              {/* Action / Borrowing Info */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                {admin ? (
                  <>
                    <Link
                      to={`/admin/buku/${book.id}/edit`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#001743] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A255C] transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit Data Buku
                    </Link>
                    {book.status === 'available' && (
                      <Link
                        to={`/admin/peminjaman?bookId=${book.id}`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-[#0077D7] hover:bg-blue-100 transition-colors"
                      >
                        <HandHelping className="h-4 w-4" />
                        Catat Peminjaman Buku Ini
                      </Link>
                    )}
                  </>
                ) : (
                  <div className="w-full rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-700">
                    <p className="font-bold text-[#001743]">
                      {book.status === 'available'
                        ? 'Buku ini tersedia untuk dipinjam gratis di Perpustakaan Desa!'
                        : 'Buku ini sedang dipinjam warga lain.'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#0077D7]" />
                        Ambil di <strong>{book.shelf_code}</strong> ({book.box_group})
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

        {/* Related Books */}
        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#001743] mb-4">
              Buku Lain di Kategori {book.category}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/buku/${item.id}`}
                  className="group flex flex-col rounded-2xl bg-white p-3 shadow-xs ring-1 ring-slate-200/80 hover:shadow-md hover:ring-blue-300 transition-all"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden rounded-xl">
                    <BookCover
                      book={item}
                      className="h-full w-full group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-[#0077D7]">
                    {item.title}
                  </h3>
                  <p className="mt-auto pt-1.5 text-xs font-mono text-slate-400">
                    {item.inventory_no}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
