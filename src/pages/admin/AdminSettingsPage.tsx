import { useEffect, useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  RotateCcw,
  Save,
} from 'lucide-react'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToast } from '../../context/ToastContext'
import { isSupabaseConfigured } from '../../lib/supabase'
import {
  getAllBooksForExport,
  getSettings,
  resetDemoData,
  updateSettings,
} from '../../services/libraryService'
import type { LibrarySettings } from '../../types/library'
import { exportBooksToCsv } from '../../utils/formatters'

export function AdminSettingsPage() {
  const { showToast } = useToast()
  const [form, setForm] = useState<LibrarySettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  useEffect(() => {
    getSettings().then(setForm)
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    setSaving(true)
    try {
      const updated = await updateSettings(form)
      setForm(updated)
      showToast('Pengaturan perpustakaan berhasil disimpan!', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleExportCsv = async () => {
    const books = await getAllBooksForExport()
    exportBooksToCsv(books)
    showToast(`Berhasil mengunduh ${books.length.toLocaleString('id-ID')} buku (CSV).`, 'success')
  }

  const handleResetDemo = () => {
    resetDemoData()
    setResetOpen(false)
    showToast('Data demo berhasil direset ke 1.000 buku awal Perpusnas RI.', 'info')
    getSettings().then(setForm)
  }

  if (!form) {
    return <div className="h-72 rounded-2xl bg-white ring-1 ring-slate-200 animate-pulse" />
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#001743]">
          Pengaturan &amp; Integrasi Database
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Kelola profil layanan perpustakaan desa dan status koneksi Supabase PostgreSQL.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Library Settings Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200/80 space-y-4"
        >
          <h2 className="text-base font-bold text-[#001743] pb-3 border-b border-slate-100">
            Profil Perpustakaan Desa
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Brand Aplikasi
              </label>
              <input
                type="text"
                value={form.village_name}
                onChange={(e) => setForm({ ...form, village_name: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Resmi Perpustakaan
              </label>
              <input
                type="text"
                value={form.library_name}
                onChange={(e) => setForm({ ...form, library_name: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alamat Balai / Perpustakaan
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jam Operasional
              </label>
              <input
                type="text"
                value={form.open_hours}
                onChange={(e) => setForm({ ...form, open_hours: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kontak Pengurus
              </label>
              <input
                type="text"
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Lama Pinjam Default (Hari)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.max_loan_days}
                onChange={(e) => setForm({ ...form, max_loan_days: Number(e.target.value) })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Maks. Buku / Warga
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={form.max_books_per_member}
                onChange={(e) =>
                  setForm({ ...form, max_books_per_member: Number(e.target.value) })
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Pesan Sambutan Katalog Publik
            </label>
            <textarea
              rows={3}
              value={form.announcement}
              onChange={(e) => setForm({ ...form, announcement: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#001743] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C] cursor-pointer disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>

        {/* Supabase Status & Data Tools */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200/80">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  isSupabaseConfigured
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {isSupabaseConfigured ? (
                  <Database className="h-5 w-5" />
                ) : (
                  <HardDrive className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {isSupabaseConfigured ? 'Supabase PostgreSQL Aktif' : 'Mode Demo Lokal Aktif'}
                </p>
                <p className="text-xs text-slate-500">
                  {isSupabaseConfigured
                    ? 'Semua CRUD & Auth tersimpan ke database cloud.'
                    : '1.000 buku asli tersimpan lokal di browser.'}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#F8F7F4] p-4 text-xs text-slate-600 space-y-2.5 ring-1 ring-slate-200/70">
              <p className="font-bold text-[#001743]">Cara Menghubungkan ke Supabase (3 Langkah):</p>
              <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
                <li>
                  Buat project gratis di <strong>supabase.com</strong>, lalu jalankan{' '}
                  <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">
                    supabase/schema.sql
                  </code>{' '}
                  di SQL Editor.
                </li>
                <li>
                  Jalankan{' '}
                  <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">
                    supabase/seed.sql
                  </code>{' '}
                  untuk memasukkan seluruh <strong>1.000 buku Perpusnas RI</strong> sekaligus.
                </li>
                <li>
                  Salin <code className="font-mono">.env.example</code> menjadi{' '}
                  <code className="font-mono">.env</code> dan isi{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> &amp;{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, lalu buat akun admin di
                  menu Authentication → Users.
                </li>
              </ol>
              {isSupabaseConfigured && (
                <p className="flex items-center gap-1.5 text-emerald-700 font-semibold pt-1">
                  <CheckCircle2 className="h-4 w-4" />
                  Koneksi Supabase siap digunakan.
                </p>
              )}
            </div>
          </div>

          {/* Data Utilities */}
          <div className="rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200/80 space-y-3">
            <h3 className="text-sm font-bold text-[#001743]">Backup &amp; Utilitas Data</h3>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Unduh Seluruh Katalog (.CSV)
            </button>

            {!isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Data Demo ke 1.000 Buku Awal
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={resetOpen}
        title="Reset Data Demo Lokal?"
        description="Seluruh perubahan uji coba (tambah/edit/hapus buku dan peminjaman di browser ini) akan dikembalikan ke 1.000 data buku asli Perpusnas RI."
        confirmLabel="Ya, Reset Sekarang"
        onConfirm={handleResetDemo}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  )
}
