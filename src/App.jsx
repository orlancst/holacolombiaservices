import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout/Layout';
import AdminLayout from './components/Layout/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';
import About from './pages/About';
import Services from './pages/Services';
import SpanishClasses from './pages/SpanishClasses';
import Languages from './pages/Languages';
import Carnival from './pages/Carnival';
import Tourism from './pages/Tourism';
import Contact from './pages/Contact';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminOptions from './pages/admin/AdminOptions';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="services" element={<Services />} />
            <Route path="spanish-classes" element={<SpanishClasses />} />
            <Route path="languages" element={<Languages />} />
            <Route path="carnival" element={<Carnival />} />
            <Route path="tourism" element={<Tourism />} />
            <Route path="request-service" element={<Contact />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>

          {/* Admin Login (public, but hidden) */}
          <Route path="/admin/login" element={<ErrorBoundary><AdminLogin /></ErrorBoundary>} />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ErrorBoundary>
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              </ErrorBoundary>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="options" element={<AdminOptions />} />
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
