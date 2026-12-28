import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import { SiteProvider } from './context/SiteContext';
import { SiteLayout } from './components/layout/SiteLayout';
import { ScrollToTop } from './components/layout/ScrollToTop';

import { HomePage } from './pages/HomePage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { AgentsPage } from './pages/AgentsPage';
import { InsightsPage } from './pages/InsightsPage';
import { ContactPage } from './pages/ContactPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { NotFoundPage } from './pages/NotFoundPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <SiteProvider>
            <ScrollToTop />
            <Routes>
              {/* Standalone Admin Dashboard at /admin (lazy loaded for zero overhead on public pages) */}
              <Route
                path="/admin"
                element={
                  <Suspense
                    fallback={
                      <div className="min-h-screen bg-[#070d1d] flex items-center justify-center text-white text-xs">
                        Loading Admin Console...
                      </div>
                    }
                  >
                    <AdminPage />
                  </Suspense>
                }
              />

              {/* Public Site Shell */}
              <Route element={<SiteLayout />}>
                <Route index element={<HomePage />} />
                <Route path="properties" element={<PropertiesPage />} />
                <Route path="properties/:id" element={<PropertyDetailPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="services" element={<ServicesPage />} />
                <Route path="agents" element={<AgentsPage />} />
                <Route path="insights" element={<InsightsPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="reset-password" element={<ResetPasswordPage />} />
                {/* Clean Root-Level Property Slugs (domain.com/<property-slug>) */}
                <Route path=":slug" element={<PropertyDetailPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </SiteProvider>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
