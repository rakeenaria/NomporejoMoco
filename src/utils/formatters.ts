import type { Book } from '../types/library'

export function formatDateId(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

export function getOverdueDays(dueDateIso: string, status: 'borrowed' | 'returned'): number {
  if (status === 'returned') return 0
  const diffMs = Date.now() - new Date(dueDateIso).getTime()
  if (diffMs <= 0) return 0
  return Math.floor(diffMs / (1000 * 60 * 60 * 24))
}

export function exportBooksToCsv(books: Book[], filename = 'katalog-nomporejo-moco.csv'): void {
  const headers = [
    'ID',
    'No. Inventaris',
    'Judul Buku',
    'Penulis',
    'Penerbit',
    'Tahun Terbit',
    'Kategori',
    'Kardus',
    'Rak',
    'Jumlah',
    'Status',
    'Sumber',
  ]

  const escapeCell = (val: unknown) => {
    const str = String(val ?? '')
    return `"${str.replace(/"/g, '""')}"`
  }

  const rows = books.map((b) =>
    [
      b.id,
      b.inventory_no,
      b.title,
      b.author,
      b.publisher,
      b.published_year,
      b.category,
      b.box_group,
      b.shelf_code,
      b.quantity,
      b.status === 'available' ? 'Tersedia' : 'Dipinjam',
      b.source || '',
    ]
      .map(escapeCell)
      .join(',')
  )

  const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
