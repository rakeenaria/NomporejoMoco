import type { Book } from '../types/library'

const MAX_BOOK_SLUG_LENGTH = 60

export function slugifyTitle(title: string, maxLength = MAX_BOOK_SLUG_LENGTH): string {
  const normalized = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (normalized.length <= maxLength) return normalized

  const truncated = normalized.slice(0, maxLength)
  const lastHyphen = truncated.lastIndexOf('-')
  const clean = lastHyphen > 0 ? truncated.slice(0, lastHyphen) : truncated
  return clean.replace(/-+$/g, '')
}

export function buildBookSlug(book: Pick<Book, 'id' | 'title'>): string {
  const titleSlug = slugifyTitle(book.title)
  return titleSlug ? `${titleSlug}-${book.id}` : String(book.id)
}

export function getBookDetailPath(book: Pick<Book, 'id' | 'title'>): string {
  return `/buku/${buildBookSlug(book)}`
}

export function parseBookIdFromSlug(slugParam: string | undefined): number | null {
  if (!slugParam) return null
  const trimmed = slugParam.trim()
  const match = /^(?:[^-].*-)?(\d+)$/.exec(trimmed)
  if (!match) return null
  const numericId = Number(match[1])
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return null
  return numericId
}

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
