import type { Borrowing, LibrarySettings } from '../types/library'

function daysAgoIso(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return d.toISOString()
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(baseIso)
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export const DEFAULT_SETTINGS: LibrarySettings = {
  id: 1,
  library_name: 'Perpustakaan Desa Nomporejo',
  village_name: 'Nomporejo Moco',
  address:
    'Balai Kalurahan Nomporejo, Kapanewon Galur, Kabupaten Kulon Progo, D.I. Yogyakarta',
  open_hours: 'Senin – Sabtu, 08.00 – 15.00 WIB',
  max_loan_days: 7,
  max_books_per_member: 3,
  contact_phone: '0812-3456-7890',
  announcement:
    'Selamat datang di katalog digital Nomporejo Moco! Seluruh koleksi 1.000 buku Bahan Bacaan Bermutu bantuan Perpustakaan Nasional RI Tahun 2024 dapat dipinjam gratis oleh warga desa.',
}

const RAW_BORROWINGS = [
  { id: 1, book_id: 5, borrower_name: 'Siti Rahmawati', borrower_dusun: 'Dusun Nomporejo RT 02 / RW 01', borrower_phone: '0812-2745-8810', days_ago: 3, loan_days: 7, status: 'borrowed' as const, notes: 'Dipinjam untuk kegiatan mendongeng PAUD' },
  { id: 2, book_id: 6, borrower_name: 'Budi Santoso', borrower_dusun: 'Dusun Karanganyar RT 04 / RW 02', borrower_phone: '0857-4312-0921', days_ago: 5, loan_days: 7, status: 'borrowed' as const, notes: 'Bacaan anak kelas 2 SD' },
  { id: 3, book_id: 10, borrower_name: 'Anisa Putri Lestari', borrower_dusun: 'Dusun Brosot Kidul RT 01 / RW 03', borrower_phone: '0821-3890-1124', days_ago: 9, loan_days: 7, status: 'borrowed' as const, notes: 'Melewati batas waktu — perlu pengingat WA' },
  { id: 4, book_id: 25, borrower_name: 'Rizky Pratama', borrower_dusun: 'Dusun Nomporejo RT 05 / RW 01', borrower_phone: '0813-9102-4451', days_ago: 2, loan_days: 7, status: 'borrowed' as const, notes: 'Tugas kliping budaya sekolah' },
  { id: 5, book_id: 108, borrower_name: 'Dewi Wulandari', borrower_dusun: 'Dusun Tegalrejo RT 03 / RW 02', borrower_phone: '0856-2910-7732', days_ago: 1, loan_days: 7, status: 'borrowed' as const, notes: '' },
  { id: 6, book_id: 215, borrower_name: 'Hendra Wijaya', borrower_dusun: 'Dusun Nomporejo RT 01 / RW 01', borrower_phone: '0819-0421-6530', days_ago: 11, loan_days: 7, status: 'borrowed' as const, notes: 'Perlu konfirmasi pengembalian' },
  { id: 7, book_id: 507, borrower_name: 'Nadia Kusuma', borrower_dusun: 'Dusun Karanganyar RT 02 / RW 02', borrower_phone: '0822-4150-9823', days_ago: 4, loan_days: 7, status: 'borrowed' as const, notes: 'Koleksi fabel favorit' },
  { id: 8, book_id: 514, borrower_name: 'Fajar Nugroho', borrower_dusun: 'Dusun Sidomulyo RT 06 / RW 03', borrower_phone: '0852-9214-3011', days_ago: 2, loan_days: 7, status: 'borrowed' as const, notes: '' },
  { id: 9, book_id: 742, borrower_name: 'Rina Oktaviani', borrower_dusun: 'Dusun Nomporejo RT 03 / RW 01', borrower_phone: '0878-3911-2204', days_ago: 6, loan_days: 7, status: 'borrowed' as const, notes: 'Untuk pojok baca rumah' },
  { id: 10, book_id: 758, borrower_name: 'Dian Permatasari', borrower_dusun: 'Dusun Tegalrejo RT 01 / RW 02', borrower_phone: '0812-1560-8891', days_ago: 1, loan_days: 7, status: 'borrowed' as const, notes: 'Materi belajar IPA dasar' },
  { id: 11, book_id: 7, borrower_name: 'Agus Setiawan', borrower_dusun: 'Dusun Nomporejo RT 04 / RW 01', borrower_phone: '0815-7821-3340', days_ago: 14, loan_days: 7, returned_days_ago: 8, status: 'returned' as const, notes: 'Dikembalikan dalam kondisi baik' },
  { id: 12, book_id: 8, borrower_name: 'Lestari Handayani', borrower_dusun: 'Dusun Sidomulyo RT 02 / RW 03', borrower_phone: '0857-2501-9912', days_ago: 18, loan_days: 7, returned_days_ago: 12, status: 'returned' as const, notes: 'Dikembalikan tepat waktu' },
  { id: 13, book_id: 19, borrower_name: 'Muhammad Ilham', borrower_dusun: 'Dusun Karanganyar RT 01 / RW 02', borrower_phone: '0821-3309-7120', days_ago: 12, loan_days: 7, returned_days_ago: 6, status: 'returned' as const, notes: '' },
  { id: 14, book_id: 501, borrower_name: 'Putri Amelia', borrower_dusun: 'Dusun Nomporejo RT 02 / RW 01', borrower_phone: '0813-2845-1109', days_ago: 10, loan_days: 7, returned_days_ago: 4, status: 'returned' as const, notes: 'Digunakan untuk kegiatan literasi sore' },
]

export function createInitialDemoBorrowings(): Borrowing[] {
  return RAW_BORROWINGS.map((item) => {
    const borrowed_at = daysAgoIso(item.days_ago)
    return {
      id: item.id,
      book_id: item.book_id,
      borrower_name: item.borrower_name,
      borrower_dusun: item.borrower_dusun,
      borrower_phone: item.borrower_phone,
      borrowed_at,
      due_date: addDaysIso(borrowed_at, item.loan_days),
      returned_at:
        item.status === 'returned' && item.returned_days_ago
          ? daysAgoIso(item.returned_days_ago)
          : null,
      status: item.status,
      notes: item.notes,
    }
  })
}
