import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { BookTransitionProvider } from './context/BookTransitionContext'
import { ToastProvider } from './context/ToastContext'
import { BookDetailPage } from './pages/BookDetailPage'
import { LoginPage } from './pages/LoginPage'
import { PublicCatalogPage } from './pages/PublicCatalogPage'

// Admin screens (including the charts library) are downloaded only when /admin is opened,
// so public visitors get a much smaller JavaScript bundle.
const AdminLayout = lazy(() =>
  import('./components/AdminLayout').then((m) => ({ default: m.AdminLayout }))
)
const AdminOverviewPage = lazy(() =>
  import('./pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
)
const AdminBooksPage = lazy(() =>
  import('./pages/admin/AdminBooksPage').then((m) => ({ default: m.AdminBooksPage }))
)
const AdminBookFormPage = lazy(() =>
  import('./pages/admin/AdminBookFormPage').then((m) => ({ default: m.AdminBookFormPage }))
)
const AdminBorrowingsPage = lazy(() =>
  import('./pages/admin/AdminBorrowingsPage').then((m) => ({ default: m.AdminBorrowingsPage }))
)
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
)

function PageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4]">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#001743] border-t-transparent" />
    </div>
  )
}

function ProtectedAdminRoute() {
  const { admin, loading } = useAuth()

  if (loading) {
    return <PageSpinner />
  }

  if (!admin) {
    return <Navigate to="/login" replace />
  }

  return <AdminLayout />
}

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <BookTransitionProvider>
            <Suspense fallback={<PageSpinner />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<PublicCatalogPage />} />
                <Route path="/buku/:slug" element={<BookDetailPage />} />
                <Route path="/login" element={<LoginPage />} />

                {/* Protected Admin Routes */}
                <Route path="/admin" element={<ProtectedAdminRoute />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="buku" element={<AdminBooksPage />} />
                  <Route path="buku/tambah" element={<AdminBookFormPage />} />
                  <Route path="buku/:id/edit" element={<AdminBookFormPage />} />
                  <Route path="peminjaman" element={<AdminBorrowingsPage />} />
                  <Route path="pengaturan" element={<AdminSettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BookTransitionProvider>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
