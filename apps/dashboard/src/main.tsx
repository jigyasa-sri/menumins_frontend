import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import './index.css'
import { RequireAuth } from './components/RequireAuth.tsx'
import { AppLayout } from './components/layout/AppLayout.tsx'
import { queryClient } from './lib/query-client.ts'
import { HomePage } from './pages/HomePage.tsx'
import { NotBuiltPage } from './pages/NotBuiltPage.tsx'
import { LoginPage } from './pages/login/LoginPage.tsx'
import { RoleCreatePage } from './pages/admin/roles/RoleCreatePage.tsx'
import { RoleEditPage } from './pages/admin/roles/RoleEditPage.tsx'
import { RoleListPage } from './pages/admin/roles/RoleListPage.tsx'
import { RoleShowPage } from './pages/admin/roles/RoleShowPage.tsx'
import { ROLE_ROUTES } from './pages/admin/roles/roles.routes.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />

              {/* Roles. The paths are the page_url the permissions API sends,
                  so the sidebar link lands here rather than on NotBuiltPage. */}
              <Route path={ROLE_ROUTES.list} element={<RoleListPage />} />
              <Route path={ROLE_ROUTES.create} element={<RoleCreatePage />} />
              <Route path={ROLE_ROUTES.show} element={<RoleShowPage />} />
              <Route path={ROLE_ROUTES.edit} element={<RoleEditPage />} />

              {/* Pages from the sidebar that have no screen of their own yet */}
              <Route path="*" element={<NotBuiltPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  </StrictMode>,
)
