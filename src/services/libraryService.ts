import rawBooksData from '../data/books.json'
import { createInitialDemoBorrowings, DEFAULT_SETTINGS } from '../data/demoSeed'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type {
  AdminUser,
  Book,
  BookFilters,
  BookInput,
  Borrowing,
  BorrowingInput,
  BorrowingWithBook,
  LibrarySettings,
  LibraryStats,
  PaginatedBooks,
} from '../types/library'

const STORAGE_KEYS = {
  BOOKS: 'nomporejo_moco_books_v4',
  BORROWINGS: 'nomporejo_moco_borrowings_v1',
  SETTINGS: 'nomporejo_moco_settings_v1',
  DEMO_AUTH: 'nomporejo_moco_demo_admin_v1',
}

const INITIAL_BOOKS = rawBooksData as Book[]

// ---------------------------------------------------------------------------
// Local Demo Storage Helpers
// ---------------------------------------------------------------------------

function readLocalBooks(): Book[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.BOOKS)
    if (stored) {
      const parsed = JSON.parse(stored) as Book[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // fallback to initial seed
  }
  return INITIAL_BOOKS.map((b) => ({ ...b }))
}

function writeLocalBooks(books: Book[]): void {
  localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books))
}

function readLocalBorrowings(): Borrowing[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.BORROWINGS)
    if (stored) {
      const parsed = JSON.parse(stored) as Borrowing[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // fallback
  }
  const initial = createInitialDemoBorrowings()
  localStorage.setItem(STORAGE_KEYS.BORROWINGS, JSON.stringify(initial))
  return initial
}

function writeLocalBorrowings(borrowings: Borrowing[]): void {
  localStorage.setItem(STORAGE_KEYS.BORROWINGS, JSON.stringify(borrowings))
}

function readLocalSettings(): LibrarySettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(stored) as Partial<LibrarySettings>) }
    }
  } catch {
    // fallback
  }
  return { ...DEFAULT_SETTINGS }
}

function writeLocalSettings(settings: LibrarySettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
}

async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxWidth = 480
        const scale = Math.min(1, maxWidth / img.width)
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(reader.result as string)
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = () => resolve(reader.result as string)
      img.src = reader.result as string
    }
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })
}

async function uploadCoverImage(file: File): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const fileName = `cover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('book-covers')
      .upload(fileName, file, { cacheControl: '3600', upsert: false })
    if (uploadError) {
      throw new Error(`Gagal mengunggah cover ke Supabase Storage: ${uploadError.message}`)
    }
    const { data } = supabase.storage.from('book-covers').getPublicUrl(fileName)
    return data.publicUrl
  }
  return fileToCompressedDataUrl(file)
}

// ---------------------------------------------------------------------------
// Auth Service
// ---------------------------------------------------------------------------

export function getDemoAdminSession(): AdminUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_AUTH)
    return raw ? (JSON.parse(raw) as AdminUser) : null
  } catch {
    return null
  }
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser()
    if (data.user) {
      return {
        id: data.user.id,
        email: data.user.email || 'admin@nomporejo.desa.id',
        name: (data.user.user_metadata?.full_name as string) || 'Admin Perpustakaan',
        role: 'Pustakawan Desa',
        mode: 'supabase',
      }
    }
  }
  return getDemoAdminSession()
}

export async function signInWithSupabase(email: string, password: string): Promise<AdminUser> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase belum dikonfigurasi pada file .env. Gunakan tombol "Masuk Mode Demo Admin" untuk mencoba langsung.'
    )
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) {
    throw new Error(error?.message || 'Email atau password tidak sesuai.')
  }
  return {
    id: data.user.id,
    email: data.user.email || email,
    name: (data.user.user_metadata?.full_name as string) || 'Admin Perpustakaan',
    role: 'Pustakawan Desa',
    mode: 'supabase',
  }
}

export function signInDemoAdmin(): AdminUser {
  const demoUser: AdminUser = {
    id: 'demo-admin',
    email: 'admin@nomporejo-moco.id',
    name: 'Admin Perpus Nomporejo',
    role: 'Mode Demo Portofolio',
    mode: 'demo',
  }
  localStorage.setItem(STORAGE_KEYS.DEMO_AUTH, JSON.stringify(demoUser))
  return demoUser
}

export async function signOutAdmin(): Promise<void> {
  localStorage.removeItem(STORAGE_KEYS.DEMO_AUTH)
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut()
  }
}

// ---------------------------------------------------------------------------
// Books Service
// ---------------------------------------------------------------------------

export async function getBooks(filters: BookFilters = {}): Promise<PaginatedBooks> {
  const page = Math.max(1, filters.page ?? 1)
  const pageSize = Math.max(1, filters.pageSize ?? 24)
  const search = filters.search?.trim() || ''
  const category = filters.category && filters.category !== 'all' ? filters.category : ''
  const shelfCode = filters.shelf_code && filters.shelf_code !== 'all' ? filters.shelf_code : ''
  const status = filters.status && filters.status !== 'all' ? filters.status : ''
  const sort = filters.sort ?? 'id_asc'

  if (isSupabaseConfigured && supabase) {
    let query = supabase.from('books').select('*', { count: 'exact' })

    if (search) {
      const safe = search.replace(/[%_,()]/g, ' ').trim()
      if (safe) {
        query = query.or(
          `title.ilike.%${safe}%,inventory_no.ilike.%${safe}%,author.ilike.%${safe}%`
        )
      }
    }
    if (category) query = query.eq('category', category)
    if (shelfCode) query = query.eq('shelf_code', shelfCode)
    if (status) query = query.eq('status', status)

    switch (sort) {
      case 'title_asc':
        query = query.order('title', { ascending: true })
        break
      case 'title_desc':
        query = query.order('title', { ascending: false })
        break
      case 'newest':
        query = query.order('id', { ascending: false })
        break
      default:
        query = query.order('id', { ascending: true })
    }

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    const { data, count, error } = await query.range(from, to)

    if (error) {
      throw new Error(`Gagal memuat data buku: ${error.message}`)
    }

    const total = count ?? 0
    return {
      items: (data as Book[]) || [],
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    }
  }

  // Local Demo Mode (1.000 real books)
  let books = readLocalBooks()
  if (search) {
    const q = search.toLowerCase()
    books = books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.inventory_no.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    )
  }
  if (category) books = books.filter((b) => b.category === category)
  if (shelfCode) books = books.filter((b) => b.shelf_code === shelfCode)
  if (status) books = books.filter((b) => b.status === status)

  books = [...books].sort((a, b) => {
    switch (sort) {
      case 'title_asc':
        return a.title.localeCompare(b.title, 'id')
      case 'title_desc':
        return b.title.localeCompare(a.title, 'id')
      case 'newest':
        return b.id - a.id
      default:
        return a.id - b.id
    }
  })

  const total = books.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * pageSize
  return {
    items: books.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  }
}

export async function getBookById(id: number): Promise<Book | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('books').select('*').eq('id', id).maybeSingle()
    if (error) throw new Error(error.message)
    return (data as Book) || null
  }
  return readLocalBooks().find((b) => b.id === id) || null
}

export async function getFeaturedBooks(): Promise<Book[]> {
  const featuredIds = [18, 36, 9, 11, 34, 3, 4, 5, 25, 1]
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('books')
      .select('*')
      .in('id', featuredIds)
    if (!error && data && data.length > 0) {
      const byId = new Map((data as Book[]).map((b) => [b.id, b]))
      const ordered = featuredIds
        .map((id) => byId.get(id))
        .filter((b): b is Book => Boolean(b))
      return ordered.length > 0 ? ordered : (data as Book[])
    }
  }
  const all = readLocalBooks()
  const byId = new Map(all.map((b) => [b.id, b]))
  const picked = featuredIds.map((id) => byId.get(id)).filter((b): b is Book => Boolean(b))
  return picked.length >= 10 ? picked : all.slice(0, 10)
}

export async function getRelatedBooks(category: string, excludeId: number): Promise<Book[]> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('books')
      .select('*')
      .eq('category', category)
      .neq('id', excludeId)
      .limit(4)
    return (data as Book[]) || []
  }
  return readLocalBooks()
    .filter((b) => b.category === category && b.id !== excludeId)
    .slice(0, 4)
}

export async function getNextInventorySuggestion(): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('books')
      .select('id')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle()
    const nextId = ((data as { id?: number } | null)?.id ?? 1000) + 1
    return `${String(nextId).padStart(4, '0')}/A-PN/${new Date().getFullYear()}`
  }
  const books = readLocalBooks()
  const maxId = books.reduce((max, b) => Math.max(max, b.id), 0)
  return `${String(maxId + 1).padStart(4, '0')}/A-PN/${new Date().getFullYear()}`
}

export async function createBook(input: BookInput, coverFile?: File | null): Promise<Book> {
  let cover_url = input.cover_url
  if (coverFile) {
    cover_url = await uploadCoverImage(coverFile)
  }

  const payload = { ...input, cover_url }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('books').insert(payload).select().single()
    if (error) throw new Error(`Gagal menyimpan buku: ${error.message}`)
    return data as Book
  }

  const books = readLocalBooks()
  if (books.some((b) => b.inventory_no.toLowerCase() === payload.inventory_no.toLowerCase())) {
    throw new Error(`Nomor inventaris "${payload.inventory_no}" sudah digunakan.`)
  }
  const nextId = books.reduce((max, b) => Math.max(max, b.id), 0) + 1
  const created: Book = {
    ...payload,
    id: nextId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  writeLocalBooks([created, ...books])
  return created
}

export async function updateBook(
  id: number,
  input: Partial<BookInput>,
  coverFile?: File | null
): Promise<Book> {
  let cover_url = input.cover_url
  if (coverFile) {
    cover_url = await uploadCoverImage(coverFile)
  }

  const payload = { ...input, ...(coverFile ? { cover_url } : {}) }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('books')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (error) throw new Error(`Gagal memperbarui buku: ${error.message}`)
    return data as Book
  }

  const books = readLocalBooks()
  const index = books.findIndex((b) => b.id === id)
  if (index === -1) throw new Error('Buku tidak ditemukan.')
  const updated: Book = {
    ...books[index],
    ...payload,
    updated_at: new Date().toISOString(),
  }
  books[index] = updated
  writeLocalBooks(books)
  return updated
}

export async function deleteBook(id: number): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('books').delete().eq('id', id)
    if (error) throw new Error(`Gagal menghapus buku: ${error.message}`)
    return
  }

  const books = readLocalBooks().filter((b) => b.id !== id)
  writeLocalBooks(books)
  const borrowings = readLocalBorrowings().filter((br) => br.book_id !== id)
  writeLocalBorrowings(borrowings)
}

export async function searchAvailableBooks(queryText: string): Promise<Book[]> {
  const q = queryText.trim()
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('books')
      .select('*')
      .eq('status', 'available')
      .order('id', { ascending: true })
      .limit(15)
    if (q) {
      const safe = q.replace(/[%_,()]/g, ' ').trim()
      if (safe) {
        query = query.or(`title.ilike.%${safe}%,inventory_no.ilike.%${safe}%`)
      }
    }
    const { data } = await query
    return (data as Book[]) || []
  }

  const lower = q.toLowerCase()
  return readLocalBooks()
    .filter(
      (b) =>
        b.status === 'available' &&
        (!lower ||
          b.title.toLowerCase().includes(lower) ||
          b.inventory_no.toLowerCase().includes(lower))
    )
    .slice(0, 15)
}

// ---------------------------------------------------------------------------
// Borrowings Service
// ---------------------------------------------------------------------------

export async function getBorrowings(
  statusFilter: 'all' | 'borrowed' | 'returned' = 'all',
  search = ''
): Promise<BorrowingWithBook[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('borrowings')
      .select('*, book:books(id, title, inventory_no, shelf_code, category, cover_url)')
      .order('borrowed_at', { ascending: false })

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter)
    }

    const { data, error } = await query
    if (error) throw new Error(`Gagal memuat data peminjaman: ${error.message}`)

    let rows = (data as BorrowingWithBook[]) || []
    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (r) =>
          r.borrower_name.toLowerCase().includes(q) ||
          r.borrower_dusun.toLowerCase().includes(q) ||
          r.book?.title.toLowerCase().includes(q) ||
          r.book?.inventory_no.toLowerCase().includes(q)
      )
    }
    return rows
  }

  const books = readLocalBooks()
  const bookMap = new Map(books.map((b) => [b.id, b]))
  let borrowings = readLocalBorrowings()
    .map<BorrowingWithBook>((br) => {
      const book = bookMap.get(br.book_id)
      return {
        ...br,
        book: book
          ? {
              id: book.id,
              title: book.title,
              inventory_no: book.inventory_no,
              shelf_code: book.shelf_code,
              category: book.category,
              cover_url: book.cover_url,
            }
          : undefined,
      }
    })
    .sort((a, b) => new Date(b.borrowed_at).getTime() - new Date(a.borrowed_at).getTime())

  if (statusFilter !== 'all') {
    borrowings = borrowings.filter((b) => b.status === statusFilter)
  }

  if (search.trim()) {
    const q = search.toLowerCase()
    borrowings = borrowings.filter(
      (r) =>
        r.borrower_name.toLowerCase().includes(q) ||
        r.borrower_dusun.toLowerCase().includes(q) ||
        r.book?.title.toLowerCase().includes(q) ||
        r.book?.inventory_no.toLowerCase().includes(q)
    )
  }

  return borrowings
}

export async function createBorrowing(input: BorrowingInput): Promise<Borrowing> {
  const now = new Date()
  const due = new Date(now)
  due.setDate(due.getDate() + Math.max(1, input.loan_days))

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('borrowings')
      .insert({
        book_id: input.book_id,
        borrower_name: input.borrower_name,
        borrower_dusun: input.borrower_dusun,
        borrower_phone: input.borrower_phone,
        borrowed_at: now.toISOString(),
        due_date: due.toISOString(),
        status: 'borrowed',
        notes: input.notes,
      })
      .select()
      .single()

    if (error) throw new Error(`Gagal mencatat peminjaman: ${error.message}`)

    await supabase.from('books').update({ status: 'borrowed' }).eq('id', input.book_id)
    return data as Borrowing
  }

  const books = readLocalBooks()
  const bookIndex = books.findIndex((b) => b.id === input.book_id)
  if (bookIndex === -1) throw new Error('Buku tidak ditemukan.')
  if (books[bookIndex].status === 'borrowed') {
    throw new Error('Buku ini sedang dipinjam oleh warga lain.')
  }

  const borrowings = readLocalBorrowings()
  const nextId = borrowings.reduce((max, b) => Math.max(max, b.id), 0) + 1
  const created: Borrowing = {
    id: nextId,
    book_id: input.book_id,
    borrower_name: input.borrower_name,
    borrower_dusun: input.borrower_dusun,
    borrower_phone: input.borrower_phone,
    borrowed_at: now.toISOString(),
    due_date: due.toISOString(),
    returned_at: null,
    status: 'borrowed',
    notes: input.notes,
  }

  books[bookIndex] = { ...books[bookIndex], status: 'borrowed' }
  writeLocalBooks(books)
  writeLocalBorrowings([created, ...borrowings])
  return created
}

export async function returnBorrowing(borrowingId: number): Promise<void> {
  const returnedAt = new Date().toISOString()

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('borrowings')
      .update({ status: 'returned', returned_at: returnedAt })
      .eq('id', borrowingId)
      .select('book_id')
      .single()

    if (error) throw new Error(`Gagal memproses pengembalian: ${error.message}`)
    if (data?.book_id) {
      await supabase.from('books').update({ status: 'available' }).eq('id', data.book_id)
    }
    return
  }

  const borrowings = readLocalBorrowings()
  const idx = borrowings.findIndex((b) => b.id === borrowingId)
  if (idx === -1) throw new Error('Data peminjaman tidak ditemukan.')

  const bookId = borrowings[idx].book_id
  borrowings[idx] = { ...borrowings[idx], status: 'returned', returned_at: returnedAt }
  writeLocalBorrowings(borrowings)

  const books = readLocalBooks()
  const bookIdx = books.findIndex((b) => b.id === bookId)
  if (bookIdx !== -1) {
    books[bookIdx] = { ...books[bookIdx], status: 'available' }
    writeLocalBooks(books)
  }
}

// ---------------------------------------------------------------------------
// Stats, Settings & Utilities
// ---------------------------------------------------------------------------

export async function getLibraryStats(includeBorrowings = true): Promise<LibraryStats> {
  let allBooks: Pick<Book, 'category' | 'shelf_code' | 'box_group' | 'status' | 'quantity'>[] = []
  let borrowings: Pick<Borrowing, 'status' | 'due_date'>[] = []

  if (isSupabaseConfigured && supabase) {
    // Fetch compact columns in chunks (Supabase default max rows per call is 1000)
    const { data: chunk1 } = await supabase
      .from('books')
      .select('category, shelf_code, box_group, status, quantity')
      .range(0, 999)
    const { data: chunk2 } = await supabase
      .from('books')
      .select('category, shelf_code, box_group, status, quantity')
      .range(1000, 1999)
    allBooks = [...((chunk1 as typeof allBooks) || []), ...((chunk2 as typeof allBooks) || [])]

    if (includeBorrowings) {
      const { data: brData } = await supabase.from('borrowings').select('status, due_date')
      borrowings = (brData as typeof borrowings) || []
    }
  } else {
    allBooks = readLocalBooks()
    if (includeBorrowings) {
      borrowings = readLocalBorrowings()
    }
  }

  const categoryCounts = new Map<string, number>()
  const shelfCounts = new Map<string, { box_group: string; count: number }>()
  let availableBooks = 0
  let borrowedBooks = 0
  let totalCopies = 0

  for (const b of allBooks) {
    totalCopies += b.quantity || 1
    if (b.status === 'borrowed') borrowedBooks++
    else availableBooks++

    categoryCounts.set(b.category, (categoryCounts.get(b.category) || 0) + 1)
    const existingShelf = shelfCounts.get(b.shelf_code)
    shelfCounts.set(b.shelf_code, {
      box_group: existingShelf?.box_group || b.box_group,
      count: (existingShelf?.count || 0) + 1,
    })
  }

  const now = Date.now()
  let activeBorrowings = 0
  let overdueBorrowings = 0
  let returnedBorrowings = 0

  for (const br of borrowings) {
    if (br.status === 'borrowed') {
      activeBorrowings++
      if (new Date(br.due_date).getTime() < now) overdueBorrowings++
    } else {
      returnedBorrowings++
    }
  }

  return {
    totalBooks: allBooks.length,
    totalCopies,
    availableBooks,
    borrowedBooks,
    activeBorrowings,
    overdueBorrowings,
    returnedBorrowings,
    categories: Array.from(categoryCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    shelves: Array.from(shelfCounts.entries())
      .map(([shelf_code, info]) => ({
        shelf_code,
        box_group: info.box_group,
        count: info.count,
      }))
      .sort((a, b) => a.shelf_code.localeCompare(b.shelf_code)),
  }
}

export async function getSettings(): Promise<LibrarySettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('library_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
    if (!error && data) return data as LibrarySettings
  }
  return readLocalSettings()
}

export async function updateSettings(input: Partial<LibrarySettings>): Promise<LibrarySettings> {
  const current = await getSettings()
  const updated: LibrarySettings = { ...current, ...input, id: 1 }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('library_settings')
      .upsert(updated)
      .select()
      .single()
    if (error) throw new Error(`Gagal menyimpan pengaturan: ${error.message}`)
    return data as LibrarySettings
  }

  writeLocalSettings(updated)
  return updated
}

export async function getAllBooksForExport(): Promise<Book[]> {
  if (isSupabaseConfigured && supabase) {
    const { data: chunk1 } = await supabase.from('books').select('*').order('id').range(0, 999)
    const { data: chunk2 } = await supabase.from('books').select('*').order('id').range(1000, 1999)
    return [...((chunk1 as Book[]) || []), ...((chunk2 as Book[]) || [])]
  }
  return readLocalBooks().sort((a, b) => a.id - b.id)
}

export function resetDemoData(): void {
  localStorage.removeItem(STORAGE_KEYS.BOOKS)
  localStorage.removeItem(STORAGE_KEYS.BORROWINGS)
  localStorage.removeItem(STORAGE_KEYS.SETTINGS)
}
