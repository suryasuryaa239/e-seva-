import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, FileText, Clock, CheckCircle2, AlertCircle, ArrowRight, 
  Sparkles, UserCheck, PlusCircle, Search, User, ShieldCheck, FileClock, ChevronRight,
  FolderOpen, XCircle, CreditCard, ExternalLink, HelpCircle, Trash2, Edit3,
  Wallet, Bell, Menu, X, RotateCcw, RefreshCw, Grid, IndianRupee, LogOut
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import NotificationBell from '../components/NotificationBell';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { getCategoryStyle } from '../utils/categoryStyles';
import { getLocalizedService } from '../data/servicesCatalogData';
import { resolveMediaUrl } from '../utils/mediaUrl';

export default function UserDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, t } = useLanguage();
  const { logoutUser } = useAuth();
  const [user, setUser] = useState(null);
  const [applications, setApplications] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [siteSettings, setSiteSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');
  const [serviceSearch, setServiceSearch] = useState('');
  const [selectedCatSlug, setSelectedCatSlug] = useState('all');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    const fetchCatalogData = async () => {
      try {
        const [srvRes, catRes, setRes] = await Promise.all([
          fetch('/api/services'),
          fetch('/api/categories'),
          fetch('/api/settings')
        ]);
        if (srvRes.ok) {
          const srvData = await srvRes.json();
          setServices(Array.isArray(srvData) ? srvData.filter(s => s.is_active !== 0) : []);
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(Array.isArray(catData) ? catData : []);
        }
        if (setRes.ok) {
          const setData = await setRes.json();
          setSiteSettings(setData || {});
        }
      } catch (err) {
        console.error('Failed to load catalog data:', err);
      }
    };
    fetchCatalogData();
  }, []);

  const filteredApplications = useMemo(() => {
    if (selectedStatusFilter === 'ALL') return applications;
    if (selectedStatusFilter === 'DRAFT') return applications.filter(a => a.status === 'DRAFT');
    if (selectedStatusFilter === 'PENDING') return applications.filter(a => ['SUBMITTED', 'Pending', 'PENDING'].includes(a.status));
    if (selectedStatusFilter === 'PROCESSING') return applications.filter(a => ['UNDER_REVIEW', 'Processing', 'PROCESSING'].includes(a.status));
    if (selectedStatusFilter === 'APPROVED') return applications.filter(a => ['Approved', 'APPROVED', 'Completed', 'COMPLETED'].includes(a.status));
    if (selectedStatusFilter === 'REJECTED') return applications.filter(a => ['Rejected', 'REJECTED'].includes(a.status));
    return applications;
  }, [applications, selectedStatusFilter]);

  const filteredServices = useMemo(() => {
    const selectedCatObj =
      selectedCatSlug === 'all'
        ? null
        : categories.find((c) => (c.slug || c.name) === selectedCatSlug || c.name === selectedCatSlug);

    return services.filter(srv => {
      const catMatch =
        selectedCatSlug === 'all' ||
        srv.category_slug === selectedCatSlug ||
        srv.category_name === selectedCatSlug ||
        (selectedCatObj && (
          srv.category_id === selectedCatObj.id ||
          srv.category_slug === selectedCatObj.slug ||
          srv.category_name === selectedCatObj.name
        ));
      if (!catMatch) return false;
      if (!serviceSearch.trim()) return true;
      const q = serviceSearch.toLowerCase();
      const loc = getLocalizedService(srv, lang);
      return (
        (srv.name || '').toLowerCase().includes(q) ||
        (loc.title || '').toLowerCase().includes(q) ||
        (loc.description || '').toLowerCase().includes(q) ||
        (srv.category_name || '').toLowerCase().includes(q)
      );
    });
  }, [services, categories, selectedCatSlug, serviceSearch, lang]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token') || localStorage.getItem('eseva_user_token');
      const savedUser = localStorage.getItem('eseva_saved_user');
      if (!token && !savedUser) {
        navigate('/login?redirect=/dashboard');
        return;
      }

      let userData = null;
      try {
        if (savedUser) userData = JSON.parse(savedUser);
      } catch (e) {}

      if (userData) {
        setUser(userData);
      }

      if (token) {
        // Fetch User Info
        const userRes = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (userRes.ok) {
          const freshData = await userRes.json();
          setUser(freshData);
          localStorage.setItem('eseva_saved_user', JSON.stringify(freshData));
        } else if (userRes.status === 401 || userRes.status === 403) {
          localStorage.removeItem('token');
          localStorage.removeItem('eseva_user_token');
          localStorage.removeItem('eseva_saved_user');
          navigate('/login');
          return;
        }

        // Fetch User Applications
        const appRes = await fetch('/api/applications/my', {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (appRes.ok) {
          const appData = await appRes.json();
          setApplications(appData || []);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const [deleteTargetApp, setDeleteTargetApp] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { addToast } = useToast();

  const confirmDeleteDraft = async () => {
    if (!deleteTargetApp) return;

    try {
      setDeleting(true);
      const token = localStorage.getItem('token');
      const targetIdentifier = deleteTargetApp.id || deleteTargetApp.application_number;
      const res = await fetch(`/api/applications/${targetIdentifier}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete draft');

      setApplications(prev => prev.filter(app => 
        String(app.id) !== String(deleteTargetApp.id) && 
        String(app.application_number) !== String(deleteTargetApp.application_number)
      ));
      addToast(
        lang === 'ta' ? 'வரைவு விண்ணப்பம் நீக்கப்பட்டது' : 'Draft application deleted successfully',
        'success',
        3000
      );
      setDeleteTargetApp(null);
    } catch (err) {
      console.error('Delete draft error:', err);
      addToast(err.message || 'Failed to delete draft application', 'error', 3000);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-slate-50 py-12 px-4 flex items-center justify-center font-sans">
        <div className="bg-white rounded-3xl shadow-xl p-8 text-center max-w-sm w-full space-y-4 border border-slate-200">
          <div className="w-12 h-12 border-4 border-[#0b192c] border-t-orange-500 rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-700 font-extrabold text-xs">
            {lang === 'ta' ? 'டாஷ்போர்டு ஏற்றப்படுகிறது...' : 'Loading citizen dashboard...'}
          </p>
        </div>
      </div>
    );
  }

  // Calculate Real Metrics from applications
  const totalCount = applications.length;
  const draftCount = applications.filter(a => a.status === 'DRAFT').length;
  const pendingCount = applications.filter(a => ['SUBMITTED', 'Pending', 'PENDING'].includes(a.status)).length;
  const processingCount = applications.filter(a => ['UNDER_REVIEW', 'Processing', 'PROCESSING'].includes(a.status)).length;
  const completedCount = applications.filter(a => ['Approved', 'APPROVED', 'Completed', 'COMPLETED'].includes(a.status)).length;
  const rejectedCount = applications.filter(a => ['Rejected', 'REJECTED'].includes(a.status)).length;

  const recentApps = filteredApplications.slice(0, 6);

  const sidebarLinks = [
    { to: '/dashboard', label: lang === 'ta' ? 'டாஷ்போர்டு' : 'Dashboard', icon: LayoutDashboard },
    { to: '/profile', label: lang === 'ta' ? 'என் சுயவிவரம்' : 'My Profile', icon: User },
    { to: '/my-applications', label: lang === 'ta' ? 'சேவை வரலாறு' : 'Service History', icon: FileText },
    { to: '/payments', label: lang === 'ta' ? 'கட்டணப் பதிவேடு' : 'Payment Ledger', icon: CreditCard },
    { to: '/track', label: lang === 'ta' ? 'அனைத்து சேவை நிலை' : 'All Service Status', icon: Search },
    { to: '/notifications', label: lang === 'ta' ? 'அறிவிப்புகள்' : 'Notifications', icon: Bell },
    { to: '/services', label: lang === 'ta' ? 'சேவைப் பட்டியல்' : 'Service Directory', icon: Grid },
  ];

  const statusCards = [
    {
      key: 'ALL',
      label: t.totalSubmitted || (lang === 'ta' ? 'மொத்த விண்ணப்பங்கள்' : 'Total Applications'),
      count: totalCount,
      sub: lang === 'ta' ? 'பதிவு செய்யப்பட்டவை' : 'Logged applications',
      icon: FileText,
      gradient: 'from-[#155EEF] to-[#087BFF]',
      iconText: 'text-[#155EEF]',
      activeRing: 'ring-4 ring-[#08C7E8]/60',
    },
    {
      key: 'PENDING',
      label: lang === 'ta' ? 'நிலுவையில்' : 'Pending',
      count: pendingCount,
      sub: lang === 'ta' ? 'சமர்ப்பிக்கப்பட்டது' : 'Submitted & queued',
      icon: Clock,
      gradient: 'from-orange-500 to-amber-500',
      iconText: 'text-[#155EEF]',
      activeRing: 'ring-4 ring-orange-300',
    },
    {
      key: 'PROCESSING',
      label: t.inProcessing || (lang === 'ta' ? 'செயலாக்கத்தில்' : 'Processing'),
      count: processingCount,
      sub: lang === 'ta' ? 'அதிகாரி ஆய்வில் உள்ளது' : 'Under verification',
      icon: RefreshCw,
      gradient: 'from-violet-600 to-purple-700',
      iconText: 'text-violet-700',
      activeRing: 'ring-4 ring-violet-300',
    },
    {
      key: 'APPROVED',
      label: t.approvedApps || (lang === 'ta' ? 'அங்கீகரிக்கப்பட்டது' : 'Approved'),
      count: completedCount,
      sub: lang === 'ta' ? 'சான்றிதழ்கள் தயார்' : 'Completed & ready',
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      iconText: 'text-emerald-600',
      activeRing: 'ring-4 ring-emerald-300',
    },
    {
      key: 'REJECTED',
      label: lang === 'ta' ? 'நிராகரிக்கப்பட்டது' : 'Rejected',
      count: rejectedCount,
      sub: lang === 'ta' ? 'நிராகரிக்கப்பட்டவை' : 'Declined requests',
      icon: XCircle,
      gradient: 'from-rose-500 to-red-600',
      iconText: 'text-rose-600',
      activeRing: 'ring-4 ring-rose-300',
    },
    {
      key: 'DRAFT',
      label: lang === 'ta' ? 'வரைவுகள்' : 'Drafts',
      count: draftCount,
      sub: lang === 'ta' ? 'சேமிக்கப்பட்டவை' : 'Saved progress',
      icon: FileClock,
      gradient: 'from-[#061638] to-[#071D49]',
      iconText: 'text-[#061638]',
      activeRing: 'ring-4 ring-[#08C7E8]/60',
    },
  ];

  const logoSrc = siteSettings?.site_logo_url ? resolveMediaUrl(siteSettings.site_logo_url) : '/logo.png';

  return (
    <div className="min-h-screen bg-[#F1F6FF] flex font-sans text-[#101D3A] selection:bg-[#155EEF] selection:text-white">
      {/* MOBILE SIDEBAR BACKDROP */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#061638]/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* LEFT DARK NAVY SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-gradient-to-b from-[#061638] via-[#071D49] to-[#061638] text-white shrink-0 flex flex-col border-r border-white/10 shadow-2xl transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-white/10 flex flex-col items-center text-center relative">
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden absolute right-3 top-3 p-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-lg mb-2.5 flex items-center justify-center overflow-hidden">
            <img src={logoSrc} alt="Portal Logo" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-xs font-black tracking-wider uppercase text-white leading-tight">
            {siteSettings?.site_name || 'E-CONNECT PORTAL'}
          </h2>
          <span className="mt-1.5 px-3 py-0.5 rounded-full bg-[#155EEF]/30 border border-[#08C7E8]/30 text-[#08C7E8] text-[10px] font-extrabold tracking-widest uppercase">
            {lang === 'ta' ? 'குடிமக்கள் தளம்' : 'CITIZEN PORTAL'}
          </span>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
          <div>
            <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
              {lang === 'ta' ? 'முதன்மை மெனு' : 'MAIN MENU'}
            </p>
            <nav className="space-y-1">
              {sidebarLinks.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-[#08C7E8] to-[#155EEF] text-white shadow-md font-black'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Popular Real Services */}
          {services.length > 0 && (
            <div>
              <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                {lang === 'ta' ? 'பிரபல சேவைகள்' : 'POPULAR SERVICES'}
              </p>
              <div className="space-y-1">
                {services.slice(0, 6).map((srv) => {
                  const loc = getLocalizedService(srv, lang);
                  return (
                    <Link
                      key={srv.id}
                      to={`/apply/${srv.slug || srv.id}`}
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#08C7E8] shrink-0" />
                      <span className="truncate">{loc.title || srv.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Footer Logout */}
        <div className="p-3.5 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              logoutUser();
              navigate('/login');
            }}
            className="w-full flex items-center justify-center space-x-2 px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/25 text-xs font-extrabold transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{lang === 'ta' ? 'வெளியேறு' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
          {/* WHITE ROUNDED TOP HEADER */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-[#F1F6FF] text-[#061638] hover:bg-blue-100 transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-sm sm:text-base font-black tracking-tight text-[#061638] uppercase">
                  {siteSettings?.site_name || 'E-CONNECT'}{' '}
                  <span className="text-[#155EEF]">{lang === 'ta' ? 'குடிமக்கள் டாஷ்போர்டு' : 'CITIZEN DASHBOARD'}</span>
                </h1>
                <p className="text-xs text-[#64748B] font-semibold">
                  {lang === 'ta' ? `நல்வரவு, ${user?.name || 'குடிமகன்'} 👋` : `Welcome back, ${user?.name || 'Citizen'} 👋`}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2.5 sm:space-x-3">
              <NotificationBell />
              <Link
                to="/payments"
                className="hidden sm:inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-[#F1F6FF] hover:bg-blue-100 text-[#061638] border border-blue-100 text-xs font-extrabold transition-colors"
              >
                <CreditCard className="w-4 h-4 text-[#155EEF]" />
                <span>{lang === 'ta' ? 'கட்டணப் பதிவேடு' : 'Payment Ledger'}</span>
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-[#155EEF] hover:bg-[#071D49] text-white text-xs font-extrabold shadow-sm transition-colors"
              >
                <User className="w-4 h-4" />
                <span>{lang === 'ta' ? 'சுயவிவரம்' : 'My Profile'}</span>
              </Link>
            </div>
          </div>

          {/* 3. HERO WELCOME PANEL */}
          <div className="bg-gradient-to-r from-[#061638] via-[#071D49] to-[#155EEF] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#08C7E8]/15 blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#08C7E8] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.govTag || (lang === 'ta' ? 'தமிழ்நாடு அரசு மின்னணு இ-சேவை மையம்' : 'VERIFIED CITIZEN ACCOUNT')}</span>
              </div>
              <h2 className="text-xl sm:text-3xl font-black tracking-tight">
                {lang === 'ta' ? 'உங்கள் அனைத்து அரசு சேவைகளும் ஒரே இடத்தில்' : 'All Your Government & E-Seva Services'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                {lang === 'ta'
                  ? `மொத்த விண்ணப்பங்கள்: ${totalCount} • அங்கீகரிக்கப்பட்டவை: ${completedCount} • நிலுவையில்: ${pendingCount}`
                  : `${totalCount} Total Applications • ${completedCount} Approved • ${pendingCount} Pending Verification`}
              </p>
            </div>
            <div className="relative z-10 flex flex-wrap gap-2.5 shrink-0">
              <Link
                to="/services"
                className="inline-flex items-center space-x-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-[#08C7E8] hover:bg-white text-[#061638] font-black text-xs sm:text-sm rounded-xl shadow-md transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t.applyNewService || (lang === 'ta' ? 'புதிய சேவை' : 'Apply New Service')}</span>
              </Link>
              <Link
                to="/payments"
                className="inline-flex items-center space-x-2 px-4 py-2.5 sm:py-3 bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs sm:text-sm rounded-xl transition-all"
              >
                <CreditCard className="w-4 h-4" />
                <span>{lang === 'ta' ? 'கட்டணப் பதிவேடு' : 'Ledger'}</span>
              </Link>
              <Link
                to="/my-applications"
                className="inline-flex items-center space-x-2 px-4 py-2.5 sm:py-3 bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs sm:text-sm rounded-xl transition-all"
              >
                <FileText className="w-4 h-4" />
                <span>{lang === 'ta' ? 'வரலாறு' : 'History'}</span>
              </Link>
            </div>
          </div>

          {/* 4. SOLID GRADIENT APPLICATION STATUS CARDS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#061638] uppercase tracking-wider">
                {lang === 'ta' ? 'விண்ணப்ப நிலைகள்' : 'Application Status Overview'}
              </h3>
              {selectedStatusFilter !== 'ALL' && (
                <button
                  onClick={() => setSelectedStatusFilter('ALL')}
                  className="text-xs font-bold text-[#155EEF] hover:underline cursor-pointer"
                >
                  {lang === 'ta' ? 'அனைத்தையும் காட்டு' : 'Show All'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {statusCards.map((card) => {
                const Icon = card.icon;
                const isSelected = selectedStatusFilter === card.key;
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => {
                      setSelectedStatusFilter(card.key);
                      document.getElementById('recent-applications')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`text-left bg-gradient-to-br ${card.gradient} text-white p-4 sm:p-5 rounded-3xl shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                      isSelected ? card.activeRing : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/85 block">
                          {card.label}
                        </span>
                        <div className="text-2xl sm:text-3xl font-black text-white mt-1">{card.count}</div>
                      </div>
                      <div className={`w-10 h-10 rounded-full bg-white ${card.iconText} flex items-center justify-center shadow-sm shrink-0`}>
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-white/85 font-semibold pt-2 border-t border-white/15">
                      <span className="truncate">{card.sub}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-white shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        {/* 5. PREMIUM SERVICES CATALOG SECTION */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center space-x-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#061638] to-[#155EEF] text-white flex items-center justify-center shadow-md shrink-0">
                <Grid className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-[#061638] uppercase tracking-tight">
                  {lang === 'ta' ? 'சிறப்பு சேவைகள்' : 'PREMIUM SERVICES'}
                </h3>
                <p className="text-xs text-[#64748B] font-medium">
                  {lang === 'ta'
                    ? `தொடங்க கீழே உள்ள சேவையைத் தேர்ந்தெடுக்கவும் (${services.length} செயலில் உள்ள சேவைகள்)`
                    : `Select any service below to get started (${services.length} Active Services)`}
                </p>
              </div>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder={lang === 'ta' ? 'சேவையைத் தேடுங்கள் (PAN, Aadhaar...)' : 'Search service (e.g. PAN, Aadhaar, Voter)...'}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F1F6FF] border border-slate-200 rounded-xl text-xs sm:text-sm text-[#101D3A] placeholder-[#64748B] focus:outline-none focus:border-[#155EEF]"
              />
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible pb-1.5 sm:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCatSlug('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer shrink-0 ${
                selectedCatSlug === 'all'
                  ? 'bg-[#155EEF] text-white shadow-sm'
                  : 'bg-[#F1F6FF] text-[#64748B] hover:text-[#061638] border border-slate-200/80'
              }`}
            >
              {lang === 'ta' ? 'அனைத்தும்' : 'All'} ({services.length})
            </button>
            {categories.map((cat) => {
              const catSlug = cat.slug || cat.name;
              const isSelected = selectedCatSlug === catSlug || selectedCatSlug === cat.name;
              const catCount = services.filter(
                (s) => s.category_slug === catSlug || s.category_name === cat.name || s.category_id === cat.id
              ).length;
              return (
                <button
                  key={cat.id || catSlug}
                  type="button"
                  onClick={() => setSelectedCatSlug(catSlug)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#155EEF] text-white border-[#155EEF] shadow-sm'
                      : 'bg-white text-[#101D3A] border-slate-200 hover:border-[#155EEF]/50 hover:bg-[#F1F6FF]'
                  }`}
                >
                  {lang === 'ta' && cat.name_ta ? cat.name_ta : cat.name} ({catCount})
                </button>
              );
            })}
          </div>

          {/* 4-Column Coloured-Header Services Grid */}
          {filteredServices.length === 0 ? (
            <div className="p-8 text-center bg-[#F1F6FF] rounded-2xl border border-slate-200 text-sm text-[#64748B]">
              {lang === 'ta' ? 'தேடிய சேவை கிடைக்கவில்லை.' : 'No matching services found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredServices.map((srv) => {
                const catStyle = getCategoryStyle(srv.category_slug || srv.category_name);
                const loc = getLocalizedService(srv, lang);
                const feeNum = Number(srv.fee ?? srv.fee_amount ?? 0);
                const CatIcon = catStyle.icon || FileText;
                return (
                  <div
                    key={srv.id}
                    className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col overflow-hidden"
                  >
                    {/* Colored Header */}
                    <div className={`bg-gradient-to-br ${catStyle.solidGradient} h-24 p-3.5 flex items-start justify-between relative`}>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-white text-[10px] font-extrabold uppercase tracking-wider truncate max-w-[65%]">
                        {srv.category_name || (lang === 'ta' ? 'சேவை' : 'Service')}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#08C7E8] text-[#061638] text-[11px] font-black shadow-xs shrink-0">
                        {feeNum > 0 ? `₹${feeNum.toFixed(0)}` : (lang === 'ta' ? 'இலவசம்' : 'Free')}
                      </span>
                    </div>

                    {/* Floating White Icon Box */}
                    <div className="flex justify-center -mt-7 relative z-10">
                      <div className={`w-14 h-14 rounded-2xl bg-white shadow-md border border-slate-100 flex items-center justify-center overflow-hidden p-1.5 ${catStyle.iconText}`}>
                        {srv.image_url ? (
                          <img
                            src={resolveMediaUrl(srv.image_url)}
                            alt={loc.title || srv.name}
                            className="w-full h-full object-cover object-center rounded-xl"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextSibling) {
                                e.currentTarget.nextSibling.style.display = 'flex';
                              }
                            }}
                          />
                        ) : null}
                        <span className="flex items-center justify-center w-full h-full" style={{ display: srv.image_url ? 'none' : 'flex' }}>
                          <CatIcon className="w-6 h-6" />
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 pt-3 flex-1 flex flex-col justify-between text-center gap-4">
                      <div className="space-y-1.5">
                        <h4 className="font-black text-sm text-[#101D3A] line-clamp-2">
                          {loc.title || srv.name}
                        </h4>
                        <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                          {loc.description || srv.description}
                        </p>
                      </div>
                      <Link
                        to={`/apply/${srv.slug || srv.id}`}
                        className={`inline-flex items-center justify-center space-x-2 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r ${catStyle.solidGradient} text-white text-xs font-black uppercase tracking-wider shadow-sm hover:opacity-95 transition-opacity`}
                      >
                        <span>{lang === 'ta' ? 'சேவையைத் திற' : 'OPEN SERVICE'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 6. RECENT APPLICATIONS SECTION */}
        <div id="recent-applications" className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b pb-4 border-slate-100">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900">{t.myRecentApplications}</h3>
              <p className="text-xs text-slate-500">{lang === 'ta' ? 'உங்கள் சமீபத்திய சேவை விண்ணப்பங்கள்' : 'Your latest service submissions'}</p>
            </div>

            <Link
              to="/my-applications"
              className="text-xs font-extrabold text-[#0b192c] hover:text-[#155EEF] hover:underline flex items-center space-x-1 transition-colors"
            >
              <span>{lang === 'ta' ? 'அனைத்தையும் பார்க்க' : 'View All Applications'}</span>
              <ChevronRight className="w-4 h-4 text-orange-500" />
            </Link>
          </div>

          {/* EMPTY STATE */}
          {recentApps.length === 0 ? (
            <div className="p-10 text-center bg-slate-50/80 rounded-3xl border border-slate-200 space-y-3 max-w-lg mx-auto">
              <FolderOpen className="w-14 h-14 text-slate-300 mx-auto" />
              <h4 className="font-black text-slate-900 text-base">{t.noApplicationsFound}</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                {lang === 'ta' ? 'அரசு சேவைப் பட்டியலிலிருந்து உங்களுக்குத் தேவையான சேவையைத் தேர்ந்தெடுத்து விண்ணப்பிக்கலாம்.' : 'Start by choosing a digital service from our catalog to submit your first application.'}
              </p>
              <Link
                to="/services"
                className="inline-flex items-center space-x-2 px-5 py-3 bg-[#0b192c] text-white font-extrabold text-xs rounded-xl hover:bg-orange-600 shadow-md transition-all"
              >
                <span>{t.applyNewService}</span>
                <ArrowRight className="w-4 h-4 text-orange-400" />
              </Link>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs text-[#101D3A]">
                  <thead className="bg-[#F1F6FF] text-[#071D49] font-extrabold uppercase tracking-wider text-[10px] border-b border-blue-100">
                    <tr>
                      <th className="py-4 px-5 rounded-tl-xl">{t.appId}</th>
                      <th className="py-4 px-5">{t.serviceName}</th>
                      <th className="py-4 px-5">{t.appliedDate}</th>
                      <th className="py-4 px-5">{t.status}</th>
                      <th className="py-4 px-5 text-right rounded-tr-xl">{t.action}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {recentApps.map((app) => {
                      const isDraft = app.status === 'DRAFT';

                      return (
                        <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-4 px-4 font-mono font-bold text-slate-900">
                            <span className="bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                              {app.application_number}
                            </span>
                          </td>
                          <td className="py-4 px-4 font-extrabold text-slate-900">
                            {app.service_name || (lang === 'ta' ? 'மின்னணு சேவை' : 'Digital Service')}
                          </td>
                          <td className="py-4 px-4 text-slate-500 font-mono text-xs sm:text-sm">
                            {new Date(app.created_at || app.submitted_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="py-4 px-4">
                            <StatusBadge status={app.status} />
                          </td>
                          <td className="py-4 px-4 text-right">
                            {isDraft ? (
                              <div className="flex items-center justify-end space-x-2">
                                <Link
                                  to={`/apply/${app.service_id}?draftId=${app.id}`}
                                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] text-white font-black rounded-xl text-xs shadow-xs transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>{lang === 'ta' ? 'வரைவைத் தொடரவும்' : 'Resume Draft'}</span>
                                </Link>
                                <button
                                  onClick={() => setDeleteTargetApp(app)}
                                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 font-bold text-xs rounded-xl transition-all shadow-xs cursor-pointer"
                                  title="Delete Draft Application"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{lang === 'ta' ? 'நீக்கு' : 'Delete'}</span>
                                </button>
                              </div>
                            ) : (
                              <Link
                                to={`/my-applications/${app.id}`}
                                className="px-3.5 py-2 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-extrabold rounded-xl text-xs transition-all shadow-xs inline-block"
                              >
                                {t.viewDetails}
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE STACKED CARDS */}
              <div className="md:hidden space-y-3">
                {recentApps.map((app) => {
                  const isDraft = app.status === 'DRAFT';

                  return (
                    <div key={app.id} className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black text-[#155EEF] bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-xs">
                          {app.application_number}
                        </span>
                        <StatusBadge status={app.status} />
                      </div>

                      <div>
                        <h4 className="font-black text-slate-900 text-sm">{app.service_name || (lang === 'ta' ? 'மின்னணு சேவை' : 'Digital Service')}</h4>
                        <span className="text-xs sm:text-sm text-slate-500 font-mono">
                          {lang === 'ta' ? 'சமர்ப்பிக்கப்பட்ட தேதி: ' : 'Logged: '}{new Date(app.created_at || app.submitted_at).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </div>

                      <div>
                        {isDraft ? (
                          <div className="grid grid-cols-2 gap-2">
                            <Link
                              to={`/apply/${app.service_id}?draftId=${app.id}`}
                              className="w-full inline-flex items-center justify-center space-x-1 py-2.5 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] text-white font-black text-xs rounded-xl shadow-xs"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>{lang === 'ta' ? 'தொடர்க' : 'Resume'}</span>
                            </Link>
                            <button
                              onClick={() => setDeleteTargetApp(app)}
                              className="w-full inline-flex items-center justify-center space-x-1 py-2.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{lang === 'ta' ? 'நீக்கு' : 'Delete'}</span>
                            </button>
                          </div>
                        ) : (
                          <Link
                            to={`/my-applications/${app.id}`}
                            className="w-full block text-center py-2.5 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-extrabold text-xs rounded-xl shadow-xs"
                          >
                            {t.viewDetails}
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        </main>
      </div>

      {/* CUSTOM CENTERED CONFIRM DELETE DRAFT MODAL */}
      <ConfirmDeleteModal
        isOpen={!!deleteTargetApp}
        onClose={() => setDeleteTargetApp(null)}
        onConfirm={confirmDeleteDraft}
        applicationNumber={deleteTargetApp?.application_number}
        serviceName={deleteTargetApp?.service_name}
        loading={deleting}
      />
    </div>
  );
}

