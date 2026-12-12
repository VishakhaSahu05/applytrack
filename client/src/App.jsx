import { BrowserRouter, Route, Routes } from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { Layout } from './components/Layout.jsx';
import { RedirectIfAuthenticated, RequireAuth } from './components/RouteGuards.jsx';
import { AuthProvider } from './context/AuthProvider.jsx';
import { ToastProvider } from './context/ToastProvider.jsx';
import { ApplicationDetailPage } from './pages/ApplicationDetailPage.jsx';
import { ApplicationsPage } from './pages/ApplicationsPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { EditApplicationPage } from './pages/EditApplicationPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NewApplicationPage } from './pages/NewApplicationPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route element={<RedirectIfAuthenticated />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              <Route element={<RequireAuth />}>
                <Route element={<Layout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="applications" element={<ApplicationsPage />} />
                  <Route path="applications/new" element={<NewApplicationPage />} />
                  <Route path="applications/:id" element={<ApplicationDetailPage />} />
                  <Route path="applications/:id/edit" element={<EditApplicationPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
