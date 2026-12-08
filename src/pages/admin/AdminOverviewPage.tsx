import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookCheck,
  BookOpen,
  BookPlus,
  Clock,
  Download,
  HandHelping,
  Layers,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useToast } from '../../context/ToastContext'
import {
  getAllBooksForExport,
  getBorrowings,
  getLibraryStats,
} from '../../services/libraryService'
import type { BorrowingWithBook, LibraryStats } from '../../types/library'
import { exportBooksToCsv, formatDateId, getOverdueDays } from '../../utils/formatters'

const BAR_COLORS = [
  '#001743',
  '#0077D7',
  '#0F766E',
  '#B45309',
  '#7C3AED',
  '#BE185D',
  '#475569',
]

export function AdminOverviewPage() {
  const { showToast } = useToast()
  const [stats, setStats] = useState<LibraryStats | null>(null)
  const [recentBorrowings, setRecentBorrowings] = useState<BorrowingWithBook[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    Promise.all([getLibraryStats(true), getBorrowings('all')])
      .then(([statsData, borrowingsData]) => {
        setStats(statsData)
        setRecentBorrowings(borrowingsData.slice(0, 6))
      })
      .finally(() => setLoading(false))
  }, [])

  const handleExport = async () => {
    setExporting(true)
    try {
      const all = await getAllBooksForExport()
      exportBooksToCsv(all)
      showToast(`Berhasil mengekspor ${all.length.toLocaleString('id-ID')} data buku ke CSV.`, 'success')
    } catch {
      showToast('Gagal mengekspor data buku.', 'error')
    } finally {
      setExporting(false)
    }
  }

  if (loading || !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white ring-1 ring-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-2xl bg-white ring-1 ring-slate-200" />
          <div className="h-80 rounded-2xl bg-white ring-1 ring-slate-200" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#001743]">
            Ringkasan Perpustakaan
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau koleksi 1.000 buku bantuan Perpusnas RI dan sirkulasi peminjaman Desa Nomporejo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Mengekspor...' : 'Export CSV'}
          </button>
          <Link
            to="/admin/peminjaman"
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-[#0077D7] hover:bg-blue-100 transition-colors"
          >
            <HandHelping className="h-4 w-4" />
            Catat Peminjaman
          </Link>
          <Link
            to="/admin/buku/tambah"
            className="inline-flex items-center gap-2 rounded-xl bg-[#001743] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A255C] transition-colors shadow-xs"
          >
            <BookPlus className="h-4 w-4" />
            Tambah Buku
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Koleksi
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#001743]">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#001743]">
            {stats.totalBooks.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.totalCopies.toLocaleString('id-ID')} eksemplar tercatat
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Buku Tersedia
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <BookCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-emerald-700">
            {stats.availableBooks.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {((stats.availableBooks / Math.max(1, stats.totalBooks)) * 100).toFixed(1)}% dari total
            koleksi
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sedang Dipinjam
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <HandHelping className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-amber-700">
            {stats.borrowedBooks.toLocaleString('id-ID')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.returnedBorrowings} transaksi telah dikembalikan
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Perlu Pengingat
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-rose-600">
            {stats.overdueBorrowings}
          </p>
          <p className="mt-1 text-xs text-slate-500">Peminjaman melewati jatuh tempo</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Distribution Bar Chart */}
        <div className="lg:col-span-8 rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-[#001743]">Distribusi Buku per Kategori</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klasifikasi otomatis berdasarkan judul koleksi Perpustakaan Nasional RI
              </p>
            </div>
            <Link
              to="/admin/buku"
              className="text-xs font-semibold text-[#0077D7] hover:text-[#001743] inline-flex items-center gap-1"
            >
              Kelola Buku
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.categories}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={145}
                  tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }}
                />
                <Tooltip
                  formatter={(value: number) => [`${value} buku`, 'Jumlah']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  radius={[0, 8, 8, 0]}
                  barSize={22}
                  isAnimationActive={false}
                >
                  {stats.categories.map((entry, idx) => (
                    <Cell key={entry.name} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="right"
                    style={{ fontSize: 11, fontWeight: 700, fill: '#334155' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Shelf / Kardus Breakdown */}
        <div className="lg:col-span-4 rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Layers className="h-4 w-4 text-[#0077D7]" />
              <h2 className="text-base font-bold text-[#001743]">Sebaran Rak &amp; Kardus</h2>
            </div>
            <p className="text-xs text-slate-500">
              Pemetaan fisik dari daftar kardus bantuan Perpusnas RI 2024
            </p>

            <div className="mt-6 space-y-5">
              {stats.shelves.map((shelf) => {
                const pct = Math.round((shelf.count / Math.max(1, stats.totalBooks)) * 100)
                return (
                  <div key={shelf.shelf_code}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <div>
                        <span className="font-bold text-slate-900">{shelf.shelf_code}</span>
                        <span className="ml-2 text-xs text-slate-500">({shelf.box_group})</span>
                      </div>
                      <span className="font-bold text-[#001743]">
                        {shelf.count.toLocaleString('id-ID')}{' '}
                        <span className="text-xs font-normal text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0077D7]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-[#F8F7F4] p-4 text-xs text-slate-600 ring-1 ring-slate-200/70">
            <p className="font-semibold text-[#001743]">Sumber Inventaris Asli</p>
            <p className="mt-1 leading-relaxed">
              Diekstrak langsung dari file Excel resmi{' '}
              <code className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-slate-200">
                daftar buku bantuan perpusnas.xlsx
              </code>{' '}
              (Total 1.000 eksemplar).
            </p>
          </div>
        </div>
      </div>

      {/* Recent Borrowings Table */}
      <div className="rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/80 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-[#001743]">Aktivitas Peminjaman Terbaru</h2>
            <p className="text-xs text-slate-500">
              Riwayat sirkulasi peminjaman dan pengembalian oleh warga Desa Nomporejo
            </p>
          </div>
          <Link
            to="/admin/peminjaman"
            className="text-xs font-semibold text-[#0077D7] hover:text-[#001743] inline-flex items-center gap-1"
          >
            Semua Sirkulasi
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Peminjam</th>
                <th className="px-6 py-3">Judul Buku</th>
                <th className="px-6 py-3">Tgl Pinjam</th>
                <th className="px-6 py-3">Jatuh Tempo</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentBorrowings.map((br) => {
                const overdue = getOverdueDays(br.due_date, br.status)
                return (
                  <tr key={br.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{br.borrower_name}</p>
                      <p className="text-xs text-slate-500">{br.borrower_dusun}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-slate-900 line-clamp-1">
                        {br.book?.title || `Buku #${br.book_id}`}
                      </p>
                      <p className="text-xs font-mono text-slate-400">
                        {br.book?.inventory_no || '—'}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateId(br.borrowed_at)}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateId(br.due_date)}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      {br.status === 'returned' ? (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                          Dikembalikan
                        </span>
                      ) : overdue > 0 ? (
                        <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-600/20">
                          Terlambat {overdue} hari
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
                          Dipinjam
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
