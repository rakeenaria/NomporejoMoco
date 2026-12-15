import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Lock, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { usePageSeo } from '../utils/seo'

export function LoginPage() {
  usePageSeo({
    title: 'Login Pustakawan — Nomporejo Moco',
    description: 'Halaman login panel pustakawan Perpustakaan Desa Nomporejo.',
    path: '/login',
    robots: 'noindex, nofollow',
  })
  const { admin, loginSupabase } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (admin) {
    return <Navigate to="/admin" replace />
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await loginSupabase(email, password)
      showToast('Berhasil masuk ke panel admin!', 'success')
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col lg:flex-row">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#001743] text-white p-12 flex-col relative overflow-hidden">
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
        </div>

        <div className="relative z-10 my-auto">
          <div className="flex items-center gap-3.5">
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
            RI Tahun 2024, pencatatan peminjaman, hingga ekspor laporan CSV.
          </p>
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

          <div className="rounded-3xl bg-white p-7 sm:p-9 shadow-card">
            <div className="flex items-center gap-3 mb-6 lg:hidden">
              <img src="/images/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
              <div>
                <p className="font-extrabold text-[#001743]">Nomporejo Moco</p>
                <p className="text-xs text-slate-500">Login Pustakawan</p>
              </div>
            </div>

            <h2 className="text-2xl font-extrabold text-[#001743]">Masuk Panel Admin</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Kelola katalog buku, peminjaman buku, dan pengaturan perpustakaan.
            </p>

            {error && (
              <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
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
                    placeholder="Masukkan email"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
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
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#001743] text-sm font-semibold text-white hover:bg-[#0A255C] transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Memverifikasi...' : 'Masuk'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
