import { Database, HardDrive } from 'lucide-react'
import { isSupabaseConfigured } from '../lib/supabase'
import type { BookStatus } from '../types/library'

export function BookStatusBadge({
  status,
  flat = false,
}: {
  status: BookStatus
  flat?: boolean
}) {
  if (status === 'available') {
    return (
      <span
        className={`inline-flex items-center border-r-[3px] border-r-[#0F6B4D] bg-white px-2 py-0.5 rounded-[3px] text-[11px] font-semibold tracking-[0.02em] text-[#0D4F3A] ${
          flat ? 'border border-slate-200/90' : 'shadow-pill'
        }`}
      >
        Tersedia
      </span>
    )
  }
  return (
    <span
      className={`inline-flex items-center border-r-[3px] border-r-[#C2590C] bg-[#FFFDF9] px-2 py-0.5 rounded-[3px] text-[11px] font-semibold tracking-[0.02em] text-[#8A3B08] ${
        flat ? 'border border-amber-900/15' : 'shadow-pill'
      }`}
    >
      Dipinjam
    </span>
  )
}

export function DataSourceBadge({ compact = false }: { compact?: boolean }) {
  if (isSupabaseConfigured) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50/80 px-2.5 py-1 text-xs font-semibold text-emerald-800 shadow-pill">
        <Database className="h-3.5 w-3.5" />
        {compact ? 'Supabase' : 'Supabase PostgreSQL'}
      </span>
    )
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-pill"
      title="Menjalankan 1.000 data buku asli Perpusnas secara lokal di browser. Tambahkan kredensial .env untuk beralih ke Supabase Cloud."
    >
      <HardDrive className="h-3.5 w-3.5 text-[#0077D7]" />
      {compact ? 'Demo Lokal' : 'Mode Demo Lokal'}
    </span>
  )
}
