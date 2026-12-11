import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Save, Trash2, X } from 'lucide-react'
import { BookCover } from '../../components/BookCover'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToast } from '../../context/ToastContext'
import {
  createBook,
  deleteBook,
  getBookById,
  getNextInventorySuggestion,
  updateBook,
} from '../../services/libraryService'
import {
  BOOK_CATEGORIES,
  SHELF_OPTIONS,
  type BookStatus,
} from '../../types/library'

export function AdminBookFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [inventoryNo, setInventoryNo] = useState('')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('Tim Penulis Perpusnas')
  const [publisher, setPublisher] = useState('Perpustakaan Nasional RI')
  const [publishedYear, setPublishedYear] = useState(2024)
  const [category, setCategory] = useState<string>(BOOK_CATEGORIES[0])
  const [shelfCode, setShelfCode] = useState<string>('Rak A')
  const [boxGroup, setBoxGroup] = useState<string>('Kardus 1–5')
  const [quantity, setQuantity] = useState(1)
  const [status, setStatus] = useState<BookStatus>('available')
  const [description, setDescription] = useState('')
  const [source, setSource] = useState('Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024')
  const [existingCoverUrl, setExistingCoverUrl] = useState<string | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    if (isEdit && id) {
      getBookById(Number(id))
        .then((book) => {
          if (cancelled) return
          if (!book) {
            showToast('Data buku tidak ditemukan.', 'error')
            navigate('/admin/buku')
            return
          }
          setInventoryNo(book.inventory_no)
          setTitle(book.title)
          setAuthor(book.author)
          setPublisher(book.publisher)
          setPublishedYear(book.published_year)
          setCategory(book.category)
          setShelfCode(book.shelf_code)
          setBoxGroup(book.box_group)
          setQuantity(book.quantity)
          setStatus(book.status)
          setDescription(book.description || '')
          setSource(book.source || 'Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024')
          setExistingCoverUrl(book.cover_url)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    } else {
      getNextInventorySuggestion()
        .then((suggested) => {
          if (!cancelled) setInventoryNo(suggested)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }

    return () => {
      cancelled = true
    }
  }, [id, isEdit, navigate, showToast])

  const handleShelfChange = (nextShelf: string) => {
    setShelfCode(nextShelf)
    const found = SHELF_OPTIONS.find((s) => s.shelf_code === nextShelf)
    if (found) setBoxGroup(found.box_group)
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('File harus berupa gambar (JPG, PNG, WebP).', 'error')
      return
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('Ukuran gambar maksimal 3 MB.', 'error')
      return
    }
    setCoverFile(file)
    const url = URL.createObjectURL(file)
    setCoverPreview(url)
  }

  const clearCover = () => {
    setCoverFile(null)
    setCoverPreview(null)
    setExistingCoverUrl(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !inventoryNo.trim()) {
      showToast('Judul buku dan Nomor Inventaris wajib diisi.', 'error')
      return
    }

    setSaving(true)
    try {
      const payload = {
        inventory_no: inventoryNo.trim(),
        title: title.trim(),
        author: author.trim() || 'Tim Penulis Perpusnas',
        publisher: publisher.trim() || 'Perpustakaan Nasional RI',
        published_year: Number(publishedYear) || 2024,
        category,
        shelf_code: shelfCode,
        box_group: boxGroup,
        quantity: Math.max(1, Number(quantity) || 1),
        status,
        cover_url: existingCoverUrl,
        description: description.trim() || null,
        source: source.trim() || null,
      }

      if (isEdit && id) {
        await updateBook(Number(id), payload, coverFile)
        showToast('Perubahan data buku berhasil disimpan!', 'success')
      } else {
        await createBook(payload, coverFile)
        showToast(`Buku "${payload.title}" berhasil ditambahkan ke katalog!`, 'success')
      }
      navigate('/admin/buku')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data buku.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    setDeleting(true)
    try {
      await deleteBook(Number(id))
      showToast('Buku berhasil dihapus dari inventaris.', 'success')
      navigate('/admin/buku')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus buku.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-8 shadow-card animate-pulse h-96" />
    )
  }

  const previewCoverUrl = coverPreview || existingCoverUrl

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/buku"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#001743] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Daftar Buku
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#001743]">
            {isEdit ? 'Edit Data Buku' : 'Tambah Buku Baru'}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Book Cover Preview & Upload */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Pratinjau Sampul Buku
            </p>
            <div className="mx-auto max-w-[220px] aspect-[3/4] rounded-xl overflow-hidden">
              <BookCover
                book={{
                  id: Number(id) || 0,
                  title: title || 'Judul Buku Baru',
                  category,
                  inventory_no: inventoryNo || '0000/A-PN/2024',
                  shelf_code: shelfCode,
                  cover_url: previewCoverUrl,
                }}
                size="md"
                className="h-full w-full !shadow-none"
              />
            </div>

            <div className="mt-4 space-y-2">
              <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-[#0077D7] hover:bg-blue-50/40 transition-colors">
                <ImagePlus className="h-4 w-4 text-[#0077D7]" />
                <span>{previewCoverUrl ? 'Ganti Foto Sampul' : 'Upload Foto Sampul'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {previewCoverUrl && (
                <button
                  type="button"
                  onClick={clearCover}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Gunakan Sampul Tipografi Otomatis
                </button>
              )}
              <p className="text-[11px] text-center text-slate-400">
                Opsional. Jika kosong, sistem membuat sampul tipografi otomatis sesuai kategori.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Metadata Form */}
        <div className="lg:col-span-8 rounded-2xl bg-white p-6 shadow-card space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                No. Inventaris <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={inventoryNo}
                onChange={(e) => setInventoryNo(e.target.value)}
                placeholder="Contoh: 1001/A-PN/2024"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors cursor-pointer"
              >
                {BOOK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul Buku <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masukkan judul lengkap buku"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Penulis
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Masukkan nama penulis"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Penerbit</label>
              <input
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Masukkan nama penerbit"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tahun Terbit
              </label>
              <input
                type="number"
                min={1950}
                max={2099}
                value={publishedYear}
                onChange={(e) => setPublishedYear(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Lokasi Rak
              </label>
              <select
                value={shelfCode}
                onChange={(e) => handleShelfChange(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors cursor-pointer"
              >
                {SHELF_OPTIONS.map((s) => (
                  <option key={s.shelf_code} value={s.shelf_code}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jumlah Eksemplar
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Status Ketersediaan
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium cursor-pointer transition-colors has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50/60 has-[:checked]:text-emerald-800">
                <input
                  type="radio"
                  name="status"
                  value="available"
                  checked={status === 'available'}
                  onChange={() => setStatus('available')}
                  className="accent-emerald-600"
                />
                Tersedia
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium cursor-pointer transition-colors has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50/60 has-[:checked]:text-amber-800">
                <input
                  type="radio"
                  name="status"
                  value="borrowed"
                  checked={status === 'borrowed'}
                  onChange={() => setStatus('borrowed')}
                  className="accent-amber-600"
                />
                Dipinjam
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Sinopsis / Keterangan Singkat
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi singkat isi buku atau catatan kondisi fisik..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Sumber Koleksi
            </label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#0077D7] focus:outline-none transition-colors"
            />
          </div>

          {/* Form Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <div>
              {isEdit && (
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  Hapus Buku
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/admin/buku"
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#001743] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A255C] cursor-pointer disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Buku'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <ConfirmModal
        open={deleteOpen}
        title="Hapus Buku Ini?"
        description={`Apakah Anda yakin ingin menghapus "${title}" (${inventoryNo}) dari koleksi perpustakaan?`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  )
}
