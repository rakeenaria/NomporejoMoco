import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  HandHelping,
  Plus,
  RotateCcw,
  Search,
  User,
  X,
} from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import {
  createBorrowing,
  getBookById,
  getBorrowings,
  getSettings,
  returnBorrowing,
  searchAvailableBooks,
} from '../../services/libraryService'
import type { Book, BorrowingWithBook } from '../../types/library'
import { formatDateId, getOverdueDays } from '../../utils/formatters'

export function AdminBorrowingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { showToast } = useToast()

  const [tab, setTab] = useState<'all' | 'borrowed' | 'returned'>('borrowed')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState<BorrowingWithBook[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)
  const [returningId, setReturningId] = useState<number | null>(null)

  // New Borrowing Modal State
  const [modalOpen, setModalOpen] = useState(false)
  const [bookQuery, setBookQuery] = useState('')
  const [bookSuggestions, setBookSuggestions] = useState<Book[]>([])
  const [selectedBook, setSelectedBook] = useState<Book | null>(null)
  const [borrowerName, setBorrowerName] = useState('')
  const [borrowerDusun, setBorrowerDusun] = useState('')
  const [borrowerPhone, setBorrowerPhone] = useState('')
  const [loanDays, setLoanDays] = useState(7)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Preload default max_loan_days
  useEffect(() => {
    getSettings().then((s) => setLoanDays(s.max_loan_days || 7))
  }, [])

  // Handle `?bookId=` query param shortcut
  useEffect(() => {
    const paramBookId = searchParams.get('bookId')
    if (!paramBookId) return
    getBookById(Number(paramBookId)).then((found) => {
      if (found && found.status === 'available') {
        setSelectedBook(found)
        setBookQuery(found.title)
        setModalOpen(true)
      }
      setSearchParams({}, { replace: true })
    })
  }, [searchParams, setSearchParams])

  // Load borrowings list
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getBorrowings(tab, search)
      .then((data) => {
        if (!cancelled) setRows(data)
      })
      .catch((err) => {
        if (!cancelled)
          showToast(err instanceof Error ? err.message : 'Gagal memuat peminjaman.', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [tab, search, refreshTick, showToast])

  // Search available books inside modal
  useEffect(() => {
    if (!modalOpen) return
    const timer = window.setTimeout(() => {
      searchAvailableBooks(bookQuery).then(setBookSuggestions)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [bookQuery, modalOpen])

  const handleReturn = async (item: BorrowingWithBook) => {
    setReturningId(item.id)
    try {
      await returnBorrowing(item.id)
      showToast(
        `Buku "${item.book?.title || '#' + item.book_id}" berhasil dikembalikan dan tersedia di rak.`,
        'success'
      )
      setRefreshTick((v) => v + 1)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses pengembalian.', 'error')
    } finally {
      setReturningId(null)
    }
  }

  const handleCreateBorrowing = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedBook) {
      showToast('Pilih buku yang tersedia terlebih dahulu.', 'error')
      return
    }
    if (!borrowerName.trim() || !borrowerDusun.trim()) {
      showToast('Nama peminjam dan alamat dusun/RT wajib diisi.', 'error')
      return
    }

    setSubmitting(true)
    try {
      await createBorrowing({
        book_id: selectedBook.id,
        borrower_name: borrowerName.trim(),
        borrower_dusun: borrowerDusun.trim(),
        borrower_phone: borrowerPhone.trim(),
        loan_days: loanDays,
        notes: notes.trim(),
      })
      showToast(`Peminjaman "${selectedBook.title}" oleh ${borrowerName} tercatat!`, 'success')
      setModalOpen(false)
      setSelectedBook(null)
      setBookQuery('')
      setBorrowerName('')
      setBorrowerDusun('')
      setBorrowerPhone('')
      setNotes('')
      setTab('borrowed')
      setRefreshTick((v) => v + 1)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mencatat peminjaman.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#001743]">
            Sirkulasi &amp; Pinjam Buku
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Catat peminjaman warga Desa Nomporejo, pantau jatuh tempo, dan proses pengembalian buku.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#001743] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C] shadow-xs cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Catat Peminjaman Baru
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
          {(
            [
              { id: 'borrowed', label: 'Sedang Dipinjam' },
              { id: 'returned', label: 'Sudah Dikembalikan' },
              { id: 'all', label: 'Semua Riwayat' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#001743] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama warga, dusun, buku..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <HandHelping className="mx-auto h-11 w-11 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-900">Belum ada data peminjaman</h3>
            <p className="mt-1 text-sm text-slate-500">
              Klik tombol &quot;Catat Peminjaman Baru&quot; untuk menambahkan transaksi sirkulasi.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Peminjam</th>
                  <th className="px-5 py-3.5">Buku</th>
                  <th className="px-5 py-3.5">Tanggal Pinjam</th>
                  <th className="px-5 py-3.5">Jatuh Tempo</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((item) => {
                  const overdue = getOverdueDays(item.due_date, item.status)
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#001743]">
                            <User className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{item.borrower_name}</p>
                            <p className="text-xs text-slate-500">{item.borrower_dusun}</p>
                            {item.borrower_phone && (
                              <p className="text-[11px] font-mono text-slate-400">
                                {item.borrower_phone}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 line-clamp-1">
                          {item.book?.title || `Buku #${item.book_id}`}
                        </p>
                        <p className="text-xs font-mono text-slate-400">
                          {item.book?.inventory_no || '—'} • {item.book?.shelf_code || ''}
                        </p>
                        {item.notes && (
                          <p className="mt-0.5 text-[11px] italic text-slate-500 line-clamp-1">
                            “{item.notes}”
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateId(item.borrowed_at)}
                      </td>
                      <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                        <span
                          className={
                            overdue > 0 ? 'font-bold text-rose-600' : 'text-slate-600'
                          }
                        >
                          {formatDateId(item.due_date)}
                        </span>
                        {item.returned_at && (
                          <span className="block text-[11px] text-emerald-700">
                            Kembali: {formatDateId(item.returned_at)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        {item.status === 'returned' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Dikembalikan
                          </span>
                        ) : overdue > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-600/20">
                            <Clock className="h-3.5 w-3.5" />
                            Terlambat {overdue} hr
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
                            Dipinjam
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {item.status === 'borrowed' ? (
                          <button
                            type="button"
                            disabled={returningId === item.id}
                            onClick={() => handleReturn(item)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {returningId === item.id ? 'Memproses...' : 'Kembalikan'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Selesai</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Borrowing Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#001743]">Catat Peminjaman Baru</h2>
                <p className="text-xs text-slate-500">
                  Pilih buku yang tersedia dan lengkapi identitas warga peminjam.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBorrowing} className="mt-5 space-y-4">
              {/* Book Searchable Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Buku (Hanya Menampilkan Buku Tersedia){' '}
                  <span className="text-rose-500">*</span>
                </label>
                {selectedBook ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {selectedBook.title}
                      </p>
                      <p className="text-xs font-mono text-slate-600">
                        {selectedBook.inventory_no} • {selectedBook.shelf_code}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBook(null)
                        setBookQuery('')
                      }}
                      className="rounded-lg p-1 text-slate-500 hover:bg-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={bookQuery}
                        onChange={(e) => setBookQuery(e.target.value)}
                        placeholder="Ketik judul atau nomor inventaris..."
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
                      {bookSuggestions.length === 0 ? (
                        <p className="p-3 text-xs text-slate-400 text-center">
                          Tidak ada buku tersedia yang cocok.
                        </p>
                      ) : (
                        bookSuggestions.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedBook(b)}
                            className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs hover:bg-blue-50/70 cursor-pointer"
                          >
                            <span className="font-semibold text-slate-800 truncate pr-2">
                              {b.title}
                            </span>
                            <span className="font-mono text-slate-400 shrink-0">
                              {b.inventory_no}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Peminjam <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  placeholder="Contoh: Siti Rahmawati"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Dusun / RT / RW <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={borrowerDusun}
                    onChange={(e) => setBorrowerDusun(e.target.value)}
                    placeholder="Dusun Nomporejo RT 02/01"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    No. WhatsApp / HP
                  </label>
                  <input
                    type="text"
                    value={borrowerPhone}
                    onChange={(e) => setBorrowerPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Durasi (Hari)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={loanDays}
                    onChange={(e) => setLoanDays(Number(e.target.value))}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Catatan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Misal: Untuk kegiatan PAUD / tugas sekolah"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#001743] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C] cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Peminjaman'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
