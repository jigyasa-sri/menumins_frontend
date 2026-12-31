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
import { RolePermissionsPage } from './pages/admin/roles/RolePermissionsPage.tsx'
import { RoleListPage } from './pages/admin/roles/RoleListPage.tsx'
import { RoleShowPage } from './pages/admin/roles/RoleShowPage.tsx'
import { ROLE_ROUTES } from './pages/admin/roles/roles.routes.ts'
import { UserCreatePage } from './pages/admin/users/UserCreatePage.tsx'
import { UserEditPage } from './pages/admin/users/UserEditPage.tsx'
import { UserListPage } from './pages/admin/users/UserListPage.tsx'
import { UserShowPage } from './pages/admin/users/UserShowPage.tsx'
import { USER_ROUTES } from './pages/admin/users/users.routes.ts'
import { BranchCreatePage } from './pages/business/branches/BranchCreatePage.tsx'
import { BranchEditPage } from './pages/business/branches/BranchEditPage.tsx'
import { BranchListPage } from './pages/business/branches/BranchListPage.tsx'
import { BranchShowPage } from './pages/business/branches/BranchShowPage.tsx'
import { BRANCH_ROUTES } from './pages/business/branches/branches.routes.ts'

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
              <Route path={ROLE_ROUTES.permissions} element={<RolePermissionsPage />} />

              {/* Users: the members of the business picked in the header */}
              <Route path={USER_ROUTES.list} element={<UserListPage />} />
              <Route path={USER_ROUTES.create} element={<UserCreatePage />} />
              <Route path={USER_ROUTES.show} element={<UserShowPage />} />
              <Route path={USER_ROUTES.edit} element={<UserEditPage />} />

              {/* Branches of the business picked in the header */}
              <Route path={BRANCH_ROUTES.list} element={<BranchListPage />} />
              <Route path={BRANCH_ROUTES.create} element={<BranchCreatePage />} />
              <Route path={BRANCH_ROUTES.show} element={<BranchShowPage />} />
              <Route path={BRANCH_ROUTES.edit} element={<BranchEditPage />} />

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
