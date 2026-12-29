import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';
import { isGuestApplyAllowedPath, hasCitizenSession } from './utils/guestApplyAccess';

// Layout Components
import TopBar from './components/TopBar';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WhatsAppSupport from './components/WhatsAppSupport';
import FloatingBackButton from './components/FloatingBackButton';
import AnnouncementPopup from './components/AnnouncementPopup';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import Home from './pages/Home';
import ServicesDirectory from './pages/ServicesDirectory';
import CategoryView from './pages/CategoryView';
import ServiceDetails from './pages/ServiceDetails';
import ApplyService from './pages/ApplyService';
import MyApplications from './pages/MyApplications';
import ApplicationDetailView from './pages/ApplicationDetailView';
import ApplicationTracker from './pages/ApplicationTracker';
import About from './pages/About';
import Login from './pages/Login';
import UserDashboard from './pages/UserDashboard';
import UserPayments from './pages/UserPayments';
import PaymentCallback from './pages/PaymentCallback';
import Profile from './pages/Profile';
import ForgotPassword from './pages/ForgotPassword';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import ContactUs from './pages/ContactUs';
import Careers from './pages/Careers';
import UserNotifications from './pages/UserNotifications';
import AdminNotifications from './pages/AdminNotifications';
import UserNotificationPreferences from './pages/UserNotificationPreferences';
import AdminNotificationTemplates from './pages/AdminNotificationTemplates';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import RefundPolicy from './pages/RefundPolicy';
import NotFound from './pages/NotFound';

function RequireCitizenAuth({ children, allowGuestPatta = false }) {
  const { user, userToken, loading } = useAuth();
  const location = useLocation();

  if (allowGuestPatta && isGuestApplyAllowedPath(location.pathname)) {
    return children;
  }

  const isAuthenticated = hasCitizenSession(user, userToken);

  if (loading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 px-4 flex items-center justify-center font-sans">
        <div className="bg-white rounded-3xl shadow-sm p-8 text-center max-w-sm w-full space-y-4 border border-slate-200">
          <div className="w-12 h-12 border-4 border-[#0b192c] border-t-orange-500 rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-600 font-bold text-xs">Verifying citizen authentication...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return children;
}

function RequireAdminAuth({ children }) {
  const { admin, adminToken, loading } = useAuth();

  const token = adminToken || localStorage.getItem('eseva_admin_token') || localStorage.getItem('adminToken');
  const savedAdmin = localStorage.getItem('eseva_saved_admin');

  if (loading && !token && !savedAdmin) {
    return (
      <div className="min-h-screen bg-[#0b192c] py-16 px-4 flex items-center justify-center font-sans text-white">
        <div className="bg-slate-800 rounded-3xl shadow-sm p-8 text-center max-w-sm w-full space-y-4 border border-slate-700">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-white rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-300 font-bold text-xs">Verifying administrator authentication...</p>
        </div>
      </div>
    );
  }

  if (!admin && !token && !savedAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

function AppContent() {
  const location = useLocation();
  const isAdminDashboard = (location.pathname.startsWith('/admin') || location.pathname.startsWith('/admin-')) && !['/admin/login', '/admin-login'].includes(location.pathname);
  const isUserDashboard = location.pathname === '/dashboard';
  const isLoginPage = ['/login', '/register', '/admin/login', '/admin-login'].includes(location.pathname);
  const hideChrome = isAdminDashboard || isUserDashboard;
  const hideFooter = isAdminDashboard || isLoginPage || isUserDashboard;

  React.useEffect(() => {
    const applyGlobalBranding = () => {
      fetch('/api/settings')
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (!data) return;
          if (data.site_font_size) {
            document.documentElement.style.fontSize = data.site_font_size;
          }
          if (data.site_font_family) {
            const fontName = String(data.site_font_family).trim();
            const safeId = 'dynamic-google-font';
            const fontQuery = encodeURIComponent(fontName) + ':wght@400;500;600;700;800';
            let linkEl = document.getElementById(safeId);
            if (!linkEl) {
              linkEl = document.createElement('link');
              linkEl.id = safeId;
              linkEl.rel = 'stylesheet';
              document.head.appendChild(linkEl);
            }
            linkEl.href = `https://fonts.googleapis.com/css2?family=${fontQuery}&display=swap`;
            document.documentElement.style.setProperty('--site-font-family', `'${fontName}', 'Noto Sans Tamil', system-ui, sans-serif`);
            document.body.style.fontFamily = `'${fontName}', 'Noto Sans Tamil', system-ui, sans-serif`;
          }
          if (data.site_logo_url) {
            const iconLink = document.querySelector("link[rel~='icon']");
            if (iconLink) {
              const apiBase = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? 'https://e-seva-portal-iyau.onrender.com' : '');
              const url = String(data.site_logo_url).trim();
              iconLink.href = (apiBase && (url.startsWith('/api/') || url.startsWith('/uploads/'))) ? `${apiBase}${url}` : url;
            }
          }
        })
        .catch(() => {});
    };

    applyGlobalBranding();
    window.addEventListener('site-settings-updated', applyGlobalBranding);
    return () => window.removeEventListener('site-settings-updated', applyGlobalBranding);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 font-sans text-slate-900 selection:bg-indigo-500 selection:text-white">
      <ScrollToTop />
      
      {/* Top Info Bar & Main Navbar - Hidden on Admin & Citizen Dashboard Pages */}
      {!hideChrome && <TopBar />}
      {!hideChrome && <Navbar />}

      {/* Main Content Area */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<ServicesDirectory />} />
          {/* Dynamic Services & Category Routing (100% Admin & Database driven) */}
          <Route path="/services/:category" element={<CategoryView />} />
          <Route path="/category/:slug" element={<CategoryView />} />
          <Route path="/category/:category" element={<CategoryView />} />
          {/* Service Enquiry Routes */}
          <Route path="/enquiry/:slug" element={<ServiceDetails />} />
          <Route path="/enquiry/:serviceId" element={<ServiceDetails />} />
          <Route path="/service/:serviceId" element={<ServiceDetails />} />
          <Route path="/service/:slug" element={<ServiceDetails />} />
          {/* Protected Application Routes (Patta Chitta allows direct guest apply) */}
          <Route path="/apply/:serviceId" element={<RequireCitizenAuth allowGuestPatta><ApplyService /></RequireCitizenAuth>} />
          <Route path="/apply/slug/:slug" element={<RequireCitizenAuth allowGuestPatta><ApplyService /></RequireCitizenAuth>} />
          <Route path="/my-applications" element={<RequireCitizenAuth><MyApplications /></RequireCitizenAuth>} />
          <Route path="/my-applications/:id" element={<RequireCitizenAuth><ApplicationDetailView /></RequireCitizenAuth>} />
          <Route path="/track" element={<ApplicationTracker />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<RequireCitizenAuth><UserDashboard /></RequireCitizenAuth>} />
          <Route path="/payments" element={<RequireCitizenAuth><UserPayments /></RequireCitizenAuth>} />
          <Route path="/payment/callback" element={<PaymentCallback />} />
          <Route path="/profile" element={<RequireCitizenAuth><Profile /></RequireCitizenAuth>} />
          <Route path="/notifications" element={<RequireCitizenAuth><UserNotifications /></RequireCitizenAuth>} />
          <Route path="/profile/notifications" element={<RequireCitizenAuth><UserNotificationPreferences /></RequireCitizenAuth>} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/admin" element={<RequireAdminAuth><AdminDashboard /></RequireAdminAuth>} />
          <Route path="/admin/dashboard" element={<RequireAdminAuth><AdminDashboard /></RequireAdminAuth>} />
          <Route path="/admin-dashboard" element={<RequireAdminAuth><AdminDashboard /></RequireAdminAuth>} />
          <Route path="/admin/notifications" element={<RequireAdminAuth><AdminNotifications /></RequireAdminAuth>} />
          <Route path="/admin/notification-templates" element={<RequireAdminAuth><AdminNotificationTemplates /></RequireAdminAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      {/* Global Footer, Back Navigation & WhatsApp Floating Support */}
      {!hideFooter && <Footer />}
      {!hideFooter && <FloatingBackButton />}
      {!hideFooter && <WhatsAppSupport />}
      {!isAdminDashboard && <AnnouncementPopup />}

    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <Router>
              <AppContent />
            </Router>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
