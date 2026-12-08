import { Database, HardDrive } from 'lucide-react'
import { isSupabaseConfigured } from '../lib/supabase'
import type { BookStatus } from '../types/library'

export function BookStatusBadge({ status }: { status: BookStatus }) {
  if (status === 'available') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Tersedia
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Dipinjam
    </span>
  )
}

export function DataSourceBadge({ compact = false }: { compact?: boolean }) {
  if (isSupabaseConfigured) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
        <Database className="h-3.5 w-3.5" />
        {compact ? 'Supabase' : 'Supabase PostgreSQL'}
      </span>
    )
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/25"
      title="Menjalankan 1.000 data buku asli Perpusnas secara lokal di browser. Tambahkan kredensial .env untuk beralih ke Supabase Cloud."
    >
      <HardDrive className="h-3.5 w-3.5" />
      {compact ? 'Demo Lokal' : 'Mode Demo Lokal'}
    </span>
  )
}
