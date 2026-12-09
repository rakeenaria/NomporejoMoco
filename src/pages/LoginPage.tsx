import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Database, Lock, Mail, Sparkles, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function LoginPage() {
  const { admin, isSupabaseConfigured, loginSupabase, loginDemo } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (admin) {
    return <Navigate to="/admin" replace />
  }

  const handleSupabaseLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await loginSupabase(email, password)
      showToast('Berhasil masuk sebagai pustakawan Supabase!', 'success')
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoLogin = () => {
    loginDemo()
    showToast('Masuk dalam Mode Demo Admin — bebas uji coba CRUD & peminjaman!', 'info')
    navigate('/admin', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col lg:flex-row">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#001743] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #0077D7 0%, transparent 50%), radial-gradient(circle at 80% 80%, #D97706 0%, transparent 45%)',
          }}
        />
        <div className="relative z-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-blue-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog Publik
          </Link>

          <div className="mt-10 flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white p-2 shadow-md">
              <img src="/images/logo.png" alt="Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">Nomporejo Moco</h2>
              <p className="text-xs text-blue-200/80">Perpustakaan Desa Nomporejo</p>
            </div>
          </div>

          <h1 className="mt-10 font-display text-4xl font-semibold tracking-tight leading-tight">
            Kelola 1.000 Koleksi Buku &amp; Sirkulasi Warga dengan Mudah.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-blue-100/80 max-w-md">
            Panel pustakawan terintegrasi untuk mengelola inventaris bantuan Perpustakaan Nasional
            RI Tahun 2024, pencatatan peminjaman warga, hingga ekspor laporan CSV.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-3 pt-8 border-t border-white/15">
          <div className="rounded-xl bg-white/8 p-3.5">
            <p className="text-2xl font-extrabold">1.000</p>
            <p className="text-xs text-blue-200/80 mt-0.5">Judul Asli Perpusnas</p>
          </div>
          <div className="rounded-xl bg-white/8 p-3.5">
            <p className="text-2xl font-extrabold">PostgreSQL</p>
            <p className="text-xs text-blue-200/80 mt-0.5">Siap Supabase + RLS</p>
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="inline-flex lg:hidden items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#001743] mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog
          </Link>

          <div className="rounded-3xl bg-white p-7 sm:p-9 shadow-sm ring-1 ring-slate-200/80">
            <div className="flex items-center gap-3 mb-6 lg:hidden">
              <img src="/images/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
              <div>
                <p className="font-extrabold text-[#001743]">Nomporejo Moco</p>
                <p className="text-xs text-slate-500">Login Pustakawan</p>
              </div>
            </div>

            <h2 className="text-2xl font-extrabold text-[#001743]">Masuk Panel Admin</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Kelola katalog buku, peminjaman warga, dan pengaturan perpustakaan.
            </p>

            {/* 1-Click Portfolio Demo Access */}
            <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50/80 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0077D7] text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-[#001743]">
                    Akses Cepat Portofolio / Recruiter
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    Coba langsung seluruh fitur Dashboard, CRUD 1.000 buku, dan Sirkulasi Peminjaman
                    tanpa perlu membuat akun.
                  </p>
                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#001743] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C] transition-colors cursor-pointer shadow-xs"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    1-Klik Masuk Mode Demo Admin
                  </button>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 font-medium text-slate-400">
                  atau login akun Supabase Auth
                </span>
              </div>
            </div>

            {!isSupabaseConfigured && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 ring-1 ring-amber-200/80">
                <Database className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Variabel <code className="font-mono font-semibold">.env</code> Supabase belum
                  diisi. Anda bisa langsung menggunakan tombol{' '}
                  <strong>Mode Demo Admin</strong> di atas.
                </span>
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSupabaseLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email Pustakawan
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@nomporejo.desa.id"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm focus:border-[#0077D7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Memverifikasi...' : 'Masuk dengan Supabase Auth'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
