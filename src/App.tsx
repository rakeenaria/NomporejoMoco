import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/AdminLayout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { BookTransitionProvider } from './context/BookTransitionContext'
import { ToastProvider } from './context/ToastContext'
import { BookDetailPage } from './pages/BookDetailPage'
import { LoginPage } from './pages/LoginPage'
import { PublicCatalogPage } from './pages/PublicCatalogPage'
import { AdminBookFormPage } from './pages/admin/AdminBookFormPage'
import { AdminBooksPage } from './pages/admin/AdminBooksPage'
import { AdminBorrowingsPage } from './pages/admin/AdminBorrowingsPage'
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage'
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage'

function ProtectedAdminRoute() {
  const { admin, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#001743] border-t-transparent" />
      </div>
    )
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
          </BookTransitionProvider>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
