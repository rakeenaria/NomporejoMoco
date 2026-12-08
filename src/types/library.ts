export type BookStatus = 'available' | 'borrowed'

export type BookCategory =
  | 'Cerita Anak'
  | 'Sains & Alam'
  | 'Fabel & Satwa'
  | 'Keluarga & Keseharian'
  | 'Edukasi & Karakter'
  | 'Petualangan & Imajinasi'
  | 'Budaya & Nusantara'

export const BOOK_CATEGORIES: BookCategory[] = [
  'Cerita Anak',
  'Sains & Alam',
  'Fabel & Satwa',
  'Keluarga & Keseharian',
  'Edukasi & Karakter',
  'Petualangan & Imajinasi',
  'Budaya & Nusantara',
]

export const SHELF_OPTIONS = [
  { shelf_code: 'Rak A', box_group: 'Kardus 1–5', label: 'Rak A (Kardus 1–5)' },
  { shelf_code: 'Rak B', box_group: 'Kardus 6', label: 'Rak B (Kardus 6)' },
  { shelf_code: 'Rak C', box_group: 'Kardus 7', label: 'Rak C (Kardus 7)' },
] as const

export interface Book {
  id: number
  inventory_no: string
  title: string
  author: string
  publisher: string
  published_year: number
  category: string
  box_group: string
  shelf_code: string
  quantity: number
  status: BookStatus
  cover_url: string | null
  description: string | null
  source?: string | null
  created_at?: string
  updated_at?: string
}

export type BookInput = Omit<Book, 'id' | 'created_at' | 'updated_at'>

export interface Borrowing {
  id: number
  book_id: number
  borrower_name: string
  borrower_dusun: string
  borrower_phone: string
  borrowed_at: string
  due_date: string
  returned_at: string | null
  status: 'borrowed' | 'returned'
  notes: string
}

export interface BorrowingWithBook extends Borrowing {
  book?: Pick<Book, 'id' | 'title' | 'inventory_no' | 'shelf_code' | 'category' | 'cover_url'>
}

export interface BorrowingInput {
  book_id: number
  borrower_name: string
  borrower_dusun: string
  borrower_phone: string
  loan_days: number
  notes: string
}

export interface LibrarySettings {
  id: number
  library_name: string
  village_name: string
  address: string
  open_hours: string
  max_loan_days: number
  max_books_per_member: number
  contact_phone: string
  announcement: string
}

export type BookSortOption = 'id_asc' | 'title_asc' | 'title_desc' | 'newest'

export interface BookFilters {
  search?: string
  category?: string
  shelf_code?: string
  status?: 'all' | BookStatus
  sort?: BookSortOption
  page?: number
  pageSize?: number
}

export interface PaginatedBooks {
  items: Book[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface CategoryStat {
  name: string
  count: number
}

export interface ShelfStat {
  shelf_code: string
  box_group: string
  count: number
}

export interface LibraryStats {
  totalBooks: number
  totalCopies: number
  availableBooks: number
  borrowedBooks: number
  activeBorrowings: number
  overdueBorrowings: number
  returnedBorrowings: number
  categories: CategoryStat[]
  shelves: ShelfStat[]
}

export interface AdminUser {
  id: string
  email: string
  name: string
  role: string
  mode: 'supabase' | 'demo'
}
