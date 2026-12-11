import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookPlus,
  Download,
  Edit3,
  Eye,
  HandHelping,
  LayoutGrid,
  List,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { BookCover } from '../../components/BookCover'
import { ConfirmModal } from '../../components/ConfirmModal'
import { Pagination } from '../../components/Pagination'
import { BookStatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { deleteBook, getAllBooksForExport, getBooks } from '../../services/libraryService'
import {
  BOOK_CATEGORIES,
  SHELF_OPTIONS,
  type Book,
  type BookSortOption,
  type BookStatus,
} from '../../types/library'
import { exportBooksToCsv, getBookDetailPath } from '../../utils/formatters'

export function AdminBooksPage() {
  const { showToast } = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [shelfCode, setShelfCode] = useState('all')
  const [status, setStatus] = useState<'all' | BookStatus>('all')
  const [sort, setSort] = useState<BookSortOption>('id_asc')
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')
  const [page, setPage] = useState(1)
  const [refreshTick, setRefreshTick] = useState(0)

  const [books, setBooks] = useState<Book[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 220)
    return () => window.clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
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
        setTotal(res.total)
        setTotalPages(res.totalPages)
      })
      .catch((err) => {
        if (!cancelled) showToast(err instanceof Error ? err.message : 'Gagal memuat buku.', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedSearch, category, shelfCode, status, sort, page, refreshTick, showToast])

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteBook(deleteTarget.id)
      showToast(`Buku "${deleteTarget.title}" berhasil dihapus.`, 'success')
      setDeleteTarget(null)
      setRefreshTick((v) => v + 1)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus buku.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handleExport = async () => {
    try {
      const all = await getAllBooksForExport()
      exportBooksToCsv(all)
      showToast(`Berhasil mengekspor ${all.length.toLocaleString('id-ID')} buku ke CSV.`, 'success')
    } catch {
      showToast('Gagal mengekspor data buku.', 'error')
    }
  }

  const resetFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setCategory('all')
    setShelfCode('all')
    setStatus('all')
    setSort('id_asc')
    setPage(1)
  }

  const hasFilter =
    Boolean(debouncedSearch) || category !== 'all' || shelfCode !== 'all' || status !== 'all'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#001743]">
            Daftar Koleksi Buku
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-pill hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <Link
            to="/admin/buku/tambah"
            className="inline-flex items-center gap-2 rounded-xl bg-[#001743] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A255C] shadow-xs"
          >
            <BookPlus className="h-4 w-4" />
            Tambah Buku
          </Link>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white p-4 shadow-card space-y-3">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-12">
          <div className="relative col-span-2 lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari judul, penulis, atau no. inventaris..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-8 text-sm focus:border-[#0077D7] focus:outline-none"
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

          <div className="min-w-0 lg:col-span-2">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setPage(1)
              }}
              className="h-10 w-full min-w-0 truncate rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 text-xs sm:text-sm text-slate-700 focus:border-[#0077D7] focus:outline-none"
            >
              <option value="all">Semua Kategori</option>
              {BOOK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 lg:col-span-2">
            <select
              value={shelfCode}
              onChange={(e) => {
                setShelfCode(e.target.value)
                setPage(1)
              }}
              className="h-10 w-full min-w-0 truncate rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 text-xs sm:text-sm text-slate-700 focus:border-[#0077D7] focus:outline-none"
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
              className="h-10 w-full min-w-0 truncate rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 text-xs sm:text-sm text-slate-700 focus:border-[#0077D7] focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="available">Tersedia</option>
              <option value="borrowed">Dipinjam</option>
            </select>
          </div>

          <div className="min-w-0 lg:col-span-2 flex items-center gap-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as BookSortOption)
                setPage(1)
              }}
              className="h-10 w-full min-w-0 flex-1 truncate rounded-xl border border-slate-200 bg-white px-2.5 text-xs sm:text-sm text-slate-700 focus:border-[#0077D7] focus:outline-none"
            >
              <option value="id_asc">No. Inventaris</option>
              <option value="newest">Terbaru</option>
              <option value="title_asc">Judul A–Z</option>
              <option value="title_desc">Judul Z–A</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>
              Total hasil: <strong className="text-slate-900">{total.toLocaleString('id-ID')}</strong> buku
            </span>
            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#0077D7] hover:underline cursor-pointer"
              >
                Reset filter
              </button>
            )}
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#001743] text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Tabel
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#001743] text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Kartu
            </button>
          </div>
        </div>
      </div>

      {/* Books Data */}
      {loading ? (
        <div className="rounded-2xl bg-white p-6 shadow-card space-y-3 animate-pulse">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-12 rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center shadow-card">
          <p className="text-base font-bold text-slate-900">Tidak ada buku yang cocok</p>
          <p className="mt-1 text-sm text-slate-500">
            Coba ubah filter pencarian atau tambahkan koleksi buku baru.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl bg-white shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Judul &amp; Penulis</th>
                  <th className="px-4 py-3.5">No. Inventaris</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Rak / Kardus</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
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
                          className="h-12 w-9 shrink-0 rounded !shadow-none"
                        />
                        <div className="min-w-0 max-w-xs">
                          <Link
                            to={getBookDetailPath(book)}
                            className="font-semibold text-slate-900 hover:text-[#0077D7] line-clamp-1"
                          >
                            {book.title}
                          </Link>
                          <p className="text-xs text-slate-500 truncate">
                            {book.author} • {book.published_year}
                          </p>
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
                      <span className="font-semibold text-slate-800">{book.shelf_code}</span>
                      <span className="block text-[11px] text-slate-400">{book.box_group}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <BookStatusBadge status={book.status} flat />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={getBookDetailPath(book)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#001743]"
                          title="Lihat detail"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        {book.status === 'available' && (
                          <Link
                            to={`/admin/peminjaman?bookId=${book.id}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-[#0077D7]"
                            title="Pinjamkan buku ini"
                          >
                            <HandHelping className="h-4 w-4" />
                          </Link>
                        )}
                        <Link
                          to={`/admin/buku/${book.id}/edit`}
                          className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                          title="Edit buku"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(book)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Hapus buku"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map((book) => (
            <div
              key={book.id}
              className="flex flex-col rounded-2xl bg-white p-3 shadow-card"
            >
              <Link to={getBookDetailPath(book)} className="aspect-[3/4] w-full overflow-hidden rounded-xl">
                <BookCover book={book} className="h-full w-full !shadow-none" />
              </Link>
              <div className="mt-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[10px] font-mono text-slate-400">{book.inventory_no}</span>
                  <BookStatusBadge status={book.status} flat />
                </div>
                <h3 className="text-xs font-bold text-slate-900 line-clamp-2">{book.title}</h3>
                <div className="mt-auto pt-3 flex items-center gap-1.5">
                  <Link
                    to={`/admin/buku/${book.id}/edit`}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(book)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                    title="Hapus buku"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={total}
        pageSize={20}
        onPageChange={setPage}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Buku dari Inventaris?"
        description={
          deleteTarget
            ? `Buku "${deleteTarget.title}" (${deleteTarget.inventory_no}) akan dihapus permanen beserta riwayat peminjamannya.`
            : ''
        }
        confirmLabel="Ya, Hapus Buku"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
