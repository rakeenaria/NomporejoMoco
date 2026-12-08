import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  BookPlus,
  ExternalLink,
  HandHelping,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { DataSourceBadge } from './StatusBadge'

const NAV_ITEMS = [
  { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/buku', label: 'Daftar Buku', icon: BookOpen, end: false },
  { to: '/admin/buku/tambah', label: 'Tambah Buku', icon: BookPlus, end: true },
  { to: '/admin/peminjaman', label: 'Pinjam Buku', icon: HandHelping, end: false },
  { to: '/admin/pengaturan', label: 'Pengaturan', icon: Settings, end: false },
]

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { admin, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    showToast('Anda telah keluar dari panel admin.', 'info')
    navigate('/')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#001743] text-white">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-6 border-b border-white/10">
        <Link to="/admin" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            <img
              src="/images/logo.png"
              alt="Logo Nomporejo Moco"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight tracking-tight">Nomporejo Moco</p>
            <p className="text-[11px] text-blue-200/80">Panel Pustakawan</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-blue-200 hover:bg-white/10 lg:hidden cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 px-3 py-5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-white text-[#001743] shadow-sm'
                    : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}

        <div className="pt-4 mt-4 border-t border-white/10">
          <Link
            to="/"
            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-blue-200 hover:bg-white/10 hover:text-white transition-colors"
          >
            <span>Lihat Katalog Publik</span>
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </nav>

      {/* Admin Footer */}
      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="rounded-xl bg-white/8 px-3.5 py-2.5">
          <p className="text-xs font-semibold text-white truncate">
            {admin?.name || 'Admin Perpustakaan'}
          </p>
          <p className="text-[11px] text-blue-200/80 truncate">{admin?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-blue-100 hover:bg-rose-500/20 hover:border-rose-400/30 hover:text-rose-100 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex">
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500">
                Sistem Informasi Perpustakaan Desa Nomporejo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <DataSourceBadge />
            <Link
              to="/admin/buku/tambah"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#001743] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A255C] transition-colors shadow-xs"
            >
              <BookPlus className="h-3.5 w-3.5" />
              Tambah Buku
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
