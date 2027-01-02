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
import { BusinessCreatePage } from './pages/business/profile/BusinessCreatePage.tsx'
import { BusinessEditPage } from './pages/business/profile/BusinessEditPage.tsx'
import { BusinessPage } from './pages/business/profile/BusinessPage.tsx'
import { BusinessShowPage } from './pages/business/profile/BusinessShowPage.tsx'
import { BUSINESS_ROUTES } from './pages/business/profile/business.routes.ts'
import { CategoryCreatePage } from './pages/menu/categories/CategoryCreatePage.tsx'
import { CategoryEditPage } from './pages/menu/categories/CategoryEditPage.tsx'
import { CategoryListPage } from './pages/menu/categories/CategoryListPage.tsx'
import { CategoryReorderPage } from './pages/menu/categories/CategoryReorderPage.tsx'
import { CategoryShowPage } from './pages/menu/categories/CategoryShowPage.tsx'
import { CATEGORY_ROUTES } from './pages/menu/categories/categories.routes.ts'
import { ItemCreatePage } from './pages/menu/items/ItemCreatePage.tsx'
import { ItemEditPage } from './pages/menu/items/ItemEditPage.tsx'
import { ItemListPage } from './pages/menu/items/ItemListPage.tsx'
import { ItemReorderPage } from './pages/menu/items/ItemReorderPage.tsx'
import { ItemShowPage } from './pages/menu/items/ItemShowPage.tsx'
import { ITEM_ROUTES } from './pages/menu/items/items.routes.ts'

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

              {/* Business profile: the list for a super admin, the business picked
                  in the header for anyone else */}
              <Route path={BUSINESS_ROUTES.root} element={<BusinessPage />} />
              <Route path={BUSINESS_ROUTES.create} element={<BusinessCreatePage />} />
              <Route path={BUSINESS_ROUTES.show} element={<BusinessShowPage />} />
              <Route path={BUSINESS_ROUTES.edit} element={<BusinessEditPage />} />

              {/* Menu categories of the branch picked in the header; the static
                  reorder / create paths come before the :categoryId ones */}
              <Route path={CATEGORY_ROUTES.list} element={<CategoryListPage />} />
              <Route path={CATEGORY_ROUTES.create} element={<CategoryCreatePage />} />
              <Route path={CATEGORY_ROUTES.reorder} element={<CategoryReorderPage />} />
              <Route path={CATEGORY_ROUTES.show} element={<CategoryShowPage />} />
              <Route path={CATEGORY_ROUTES.edit} element={<CategoryEditPage />} />
              <Route path={ITEM_ROUTES.list} element={<ItemListPage />} />
              <Route path={ITEM_ROUTES.create} element={<ItemCreatePage />} />
              <Route path={ITEM_ROUTES.reorder} element={<ItemReorderPage />} />
              <Route path={ITEM_ROUTES.show} element={<ItemShowPage />} />
              <Route path={ITEM_ROUTES.edit} element={<ItemEditPage />} />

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
