import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import { RequireAuth } from './components/RequireAuth.tsx'
import { AppLayout } from './components/layout/AppLayout.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { NotBuiltPage } from './pages/NotBuiltPage.tsx'
import { LoginPage } from './pages/login/LoginPage.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            {/* Pages from the sidebar that have no screen of their own yet */}
            <Route path="*" element={<NotBuiltPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
