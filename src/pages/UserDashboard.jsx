import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, FileText, Clock, CheckCircle2, AlertCircle, ArrowRight, 
  Sparkles, UserCheck, PlusCircle, Search, User, ShieldCheck, FileClock, ChevronRight,
  FolderOpen, XCircle, CreditCard, ExternalLink, HelpCircle, Trash2, Edit3,
  Wallet, Bell, Menu, X, RotateCcw, RefreshCw, Grid, IndianRupee
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import NotificationBell from '../components/NotificationBell';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { getCategoryStyle } from '../utils/categoryStyles';
import { getLocalizedService } from '../data/servicesCatalogData';
import { resolveMediaUrl } from '../utils/mediaUrl';

export default function UserDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, t } = useLanguage();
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

  // Calculate Real Metrics from applications
  const totalCount = applications.length;
  const draftCount = applications.filter(a => a.status === 'DRAFT').length;
  const pendingCount = applications.filter(a => ['SUBMITTED', 'Pending', 'PENDING'].includes(a.status)).length;
  const processingCount = applications.filter(a => ['UNDER_REVIEW', 'Processing', 'PROCESSING'].includes(a.status)).length;
  const resubmitCount = applications.filter(a => ['RESUBMIT', 'Resubmit', 'RESUBMIT_REQUIRED'].includes(a.status)).length;
  const completedCount = applications.filter(a => ['Approved', 'APPROVED', 'Completed', 'COMPLETED'].includes(a.status)).length;
  const rejectedCount = applications.filter(a => ['Rejected', 'REJECTED'].includes(a.status)).length;

  const walletBalance = Number(user?.wallet_balance || 0);

  const filteredApplications = useMemo(() => {
    if (selectedStatusFilter === 'ALL') return applications;
    if (selectedStatusFilter === 'DRAFT') return applications.filter(a => a.status === 'DRAFT');
    if (selectedStatusFilter === 'PENDING') return applications.filter(a => ['SUBMITTED', 'Pending', 'PENDING'].includes(a.status));
    if (selectedStatusFilter === 'PROCESSING') return applications.filter(a => ['UNDER_REVIEW', 'Processing', 'PROCESSING'].includes(a.status));
    if (selectedStatusFilter === 'RESUBMIT') return applications.filter(a => ['RESUBMIT', 'Resubmit', 'RESUBMIT_REQUIRED'].includes(a.status));
    if (selectedStatusFilter === 'APPROVED') return applications.filter(a => ['Approved', 'APPROVED', 'Completed', 'COMPLETED'].includes(a.status));
    if (selectedStatusFilter === 'REJECTED') return applications.filter(a => ['Rejected', 'REJECTED'].includes(a.status));
    return applications;
  }, [applications, selectedStatusFilter]);

  const recentApps = filteredApplications.slice(0, 6);

  const filteredServices = useMemo(() => {
    return services.filter(srv => {
      const catMatch = selectedCatSlug === 'all' || srv.category_slug === selectedCatSlug || srv.category_name === selectedCatSlug;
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
  }, [services, selectedCatSlug, serviceSearch, lang]);

  const sidebarLinks = [
    { to: '/dashboard', label: lang === 'ta' ? 'டாஷ்போர்டு' : 'Dashboard', icon: LayoutDashboard },
    { to: '/profile', label: lang === 'ta' ? 'என் சுயவிவரம்' : 'My Profile', icon: User },
    { to: '/my-applications', label: lang === 'ta' ? 'சேவை வரலாறு' : 'Service History', icon: FileText },
    { to: '/payments', label: lang === 'ta' ? 'வாலட் பதிவேடு' : 'Wallet Ledger', icon: CreditCard },
    { to: '/payments', label: lang === 'ta' ? 'பணம் சேர் / கட்டணம்' : 'Add Money', icon: Wallet },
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
      bg: 'bg-slate-50',
      text: 'text-[#061638]',
      border: 'border-slate-200',
      activeRing: 'ring-2 ring-[#155EEF]',
    },
    {
      key: 'PENDING',
      label: lang === 'ta' ? 'நிலுவையில்' : 'Pending',
      count: pendingCount,
      sub: lang === 'ta' ? 'சமர்ப்பிக்கப்பட்டது' : 'Submitted & queued',
      icon: Clock,
      bg: 'bg-sky-50',
      text: 'text-[#155EEF]',
      border: 'border-sky-200',
      activeRing: 'ring-2 ring-[#155EEF]',
    },
    {
      key: 'PROCESSING',
      label: t.inProcessing || (lang === 'ta' ? 'செயலாக்கத்தில்' : 'Processing'),
      count: processingCount,
      sub: lang === 'ta' ? 'அதிகாரி ஆய்வில் உள்ளது' : 'Under verification',
      icon: RefreshCw,
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      border: 'border-indigo-200',
      activeRing: 'ring-2 ring-indigo-600',
    },
    {
      key: 'RESUBMIT',
      label: lang === 'ta' ? 'மீண்டும் சமர்ப்பிக்க' : 'Resubmit',
      count: resubmitCount,
      sub: lang === 'ta' ? 'திருத்தம் தேவை' : 'Action required',
      icon: RotateCcw,
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-200',
      activeRing: 'ring-2 ring-amber-500',
    },
    {
      key: 'APPROVED',
      label: t.approvedApps || (lang === 'ta' ? 'அங்கீகரிக்கப்பட்டது' : 'Approved'),
      count: completedCount,
      sub: lang === 'ta' ? 'சான்றிதழ்கள் தயார்' : 'Completed & ready',
      icon: CheckCircle2,
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      activeRing: 'ring-2 ring-emerald-600',
    },
    {
      key: 'REJECTED',
      label: lang === 'ta' ? 'நிராகரிக்கப்பட்டது' : 'Rejected',
      count: rejectedCount,
      sub: lang === 'ta' ? 'நிராகரிக்கப்பட்டவை' : 'Declined requests',
      icon: XCircle,
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200',
      activeRing: 'ring-2 ring-rose-600',
    },
    {
      key: 'DRAFT',
      label: lang === 'ta' ? 'வரைவுகள்' : 'Drafts',
      count: draftCount,
      sub: lang === 'ta' ? 'சேமிக்கப்பட்டவை' : 'Saved progress',
      icon: FileClock,
      bg: 'bg-cyan-50',
      text: 'text-cyan-700',
      border: 'border-cyan-200',
      activeRing: 'ring-2 ring-[#08C7E8]',
    },
  ];

  const logoSrc = siteSettings?.site_logo_url ? resolveMediaUrl(siteSettings.site_logo_url) : '/logo.png';

  return (
    <div className="min-h-screen bg-[#F1F6FF] flex font-sans text-[#101D3A] selection:bg-[#155EEF] selection:text-white">
      {/* MOBILE SIDEBAR BACKDROP */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#061638]/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* 1. DARK NAVY SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#061638] text-white flex flex-col border-r border-[#0f295c] shadow-2xl transform transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3">
            <img
              src={logoSrc}
              alt="E-Seva Logo"
              className="w-10 h-10 rounded-xl object-contain bg-white p-1 shadow-md"
            />
            <div>
              <span className="font-black text-base tracking-tight text-white block leading-tight">
                {siteSettings?.site_name || 'E-Connect Seva'}
              </span>
              <span className="text-[11px] font-bold text-[#08C7E8] uppercase tracking-wider">
                {lang === 'ta' ? 'பயனர் தளம்' : 'Citizen Portal'}
              </span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {sidebarLinks.map((item, idx) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to && idx === sidebarLinks.findIndex(l => l.to === item.to);
            return (
              <Link
                key={`${item.to}-${item.label}`}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#155EEF] to-[#087BFF] text-white shadow-lg shadow-[#155EEF]/30'
                    : 'text-slate-300 hover:bg-[#071D49] hover:text-white'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-[#08C7E8]' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="bg-[#071D49] rounded-2xl p-4 border border-white/10 space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold text-[#08C7E8]">
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'ta' ? 'பாதுகாப்பான சேவை' : 'Verified Portal'}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {lang === 'ta'
                ? 'உங்கள் விண்ணப்பங்கள் மற்றும் ஆவணங்கள் பாதுகாக்கப்பட்டுள்ளன.'
                : 'Your applications and documents are securely synced.'}
            </p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 2. TOP HEADER */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center space-x-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-[#061638] text-white hover:bg-[#155EEF] transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-2xl font-black text-[#061638] truncate">
                  {lang === 'ta' ? 'வணக்கம், ' : 'Welcome, '}{user?.name || (lang === 'ta' ? 'குடிமகன்' : 'Citizen')}
                </h1>
                <p className="text-xs sm:text-sm text-[#64748B] truncate">
                  {user?.email || user?.mobile || (lang === 'ta' ? 'உங்கள் சேவை விவரங்கள்' : 'Manage your digital services & status')}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2.5 sm:space-x-3 shrink-0">
              <Link
                to="/payments"
                className="hidden sm:inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-[#F1F6FF] border border-[#155EEF]/20 text-[#061638] hover:border-[#155EEF] transition-all"
              >
                <Wallet className="w-4 h-4 text-[#155EEF]" />
                <span className="text-xs font-bold text-[#64748B]">{lang === 'ta' ? 'வாலட்:' : 'Wallet:'}</span>
                <span className="text-sm font-black text-[#155EEF]">₹{walletBalance.toFixed(2)}</span>
              </Link>

              <NotificationBell />

              <Link
                to="/profile"
                className="inline-flex items-center space-x-2 px-3 py-2 rounded-xl bg-[#061638] hover:bg-[#155EEF] text-white text-xs font-bold transition-colors shadow-xs"
              >
                <User className="w-4 h-4 text-[#08C7E8]" />
                <span className="hidden md:inline">{lang === 'ta' ? 'சுயவிவரம்' : 'Profile'}</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
          {/* 3. HERO & WALLET PANEL */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Welcome Card */}
            <div className="lg:col-span-2 bg-gradient-to-br from-[#061638] via-[#071D49] to-[#155EEF] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
              <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#08C7E8]/15 blur-2xl pointer-events-none" />
              <div className="relative z-10 space-y-3">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#08C7E8] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.govTag || (lang === 'ta' ? 'தமிழ்நாடு அரசு மின்னணு இ-சேவை மையம்' : 'VERIFIED CITIZEN ACCOUNT')}</span>
                </div>
                <h2 className="text-xl sm:text-3xl font-black tracking-tight">
                  {lang === 'ta' ? 'உங்கள் அனைத்து அரசு சேவைகளும் ஒரே இடத்தில்' : 'All Your Government & E-Seva Services'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                  {t.userDashboardDesc || (lang === 'ta'
                    ? 'புதிய சேவைகளுக்கு விண்ணப்பிக்கவும், விண்ணப்ப நிலையைக் கண்காணிக்கவும், சான்றிதழ்களைப் பதிவிறக்கவும்.'
                    : 'Apply for new certificates, track live verification status, and manage your payment ledger.')}
                </p>
              </div>
              <div className="relative z-10 flex flex-wrap gap-3 mt-6">
                <Link
                  to="/services"
                  className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#08C7E8] hover:bg-white text-[#061638] font-black text-xs sm:text-sm rounded-xl shadow-md transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{t.applyNewService || (lang === 'ta' ? 'புதிய சேவை' : 'Apply New Service')}</span>
                </Link>
                <Link
                  to="/track"
                  className="inline-flex items-center space-x-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm rounded-xl transition-all"
                >
                  <Search className="w-4 h-4" />
                  <span>{t.trackAppStatus || (lang === 'ta' ? 'நிலை அறிக' : 'Track Status')}</span>
                </Link>
              </div>
            </div>

            {/* Wallet Panel */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
                    {lang === 'ta' ? 'வாலட் இருப்பு' : 'Wallet Balance'}
                  </span>
                  <div className="text-3xl font-black text-[#061638] mt-1 flex items-center">
                    <span>₹{walletBalance.toFixed(2)}</span>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#F1F6FF] text-[#155EEF] flex items-center justify-center border border-[#155EEF]/15">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                <Link
                  to="/payments"
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#155EEF] hover:bg-[#087BFF] text-white text-xs font-bold transition-colors text-center"
                >
                  <IndianRupee className="w-4 h-4 mb-1" />
                  <span>{lang === 'ta' ? 'பணம் சேர்' : 'Add Money'}</span>
                </Link>
                <Link
                  to="/payments"
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#F1F6FF] hover:bg-slate-200 text-[#061638] text-xs font-bold transition-colors text-center"
                >
                  <CreditCard className="w-4 h-4 mb-1 text-[#155EEF]" />
                  <span>{lang === 'ta' ? 'பதிவேடு' : 'Ledger'}</span>
                </Link>
                <Link
                  to="/my-applications"
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#F1F6FF] hover:bg-slate-200 text-[#061638] text-xs font-bold transition-colors text-center"
                >
                  <FileText className="w-4 h-4 mb-1 text-[#087BFF]" />
                  <span>{lang === 'ta' ? 'வரலாறு' : 'History'}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* 4. APPLICATION STATUS CARDS (ALL STATUSES WITH REAL COUNTS) */}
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
              {statusCards.map((card) => {
                const Icon = card.icon;
                const isSelected = selectedStatusFilter === card.key;
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => setSelectedStatusFilter(card.key)}
                    className={`text-left bg-white p-4 rounded-2xl border ${card.border} shadow-xs hover:shadow-md transition-all cursor-pointer space-y-2 ${
                      isSelected ? card.activeRing : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-extrabold uppercase tracking-wider ${card.text}`}>
                        {card.label}
                      </span>
                      <div className={`w-8 h-8 rounded-xl ${card.bg} ${card.text} flex items-center justify-center border ${card.border}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <div className={`text-2xl font-black ${card.text}`}>{card.count}</div>
                    <p className="text-[11px] text-[#64748B] font-medium truncate">{card.sub}</p>
                  </button>
                );
              })}
            </div>
          </div>

        {/* 4. RECENT APPLICATIONS SECTION */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b pb-4 border-slate-100">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900">{t.myRecentApplications}</h3>
              <p className="text-xs text-slate-500">{lang === 'ta' ? 'உங்கள் சமீபத்திய சேவை விண்ணப்பங்கள்' : 'Your latest service submissions'}</p>
            </div>

            <Link
              to="/my-applications"
              className="text-xs font-extrabold text-[#0b192c] hover:text-orange-600 hover:underline flex items-center space-x-1 transition-colors"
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
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-[#0b192c] text-slate-300 font-black uppercase tracking-wider text-xs border-b border-slate-800">
                    <tr>
                      <th className="py-3.5 px-4 text-orange-400">{t.appId}</th>
                      <th className="py-3.5 px-4">{t.serviceName}</th>
                      <th className="py-3.5 px-4">{t.appliedDate}</th>
                      <th className="py-3.5 px-4">{t.status}</th>
                      <th className="py-3.5 px-4 text-right">{t.action}</th>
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
                                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-xs transition-colors"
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
                                className="px-3.5 py-2 bg-[#0b192c] hover:bg-orange-600 text-white font-extrabold rounded-xl text-xs transition-all shadow-xs inline-block"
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
                        <span className="font-mono text-xs font-black text-orange-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-xs">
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
                              className="w-full inline-flex items-center justify-center space-x-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-xs"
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
                            className="w-full block text-center py-2.5 bg-[#0b192c] hover:bg-orange-600 text-white font-extrabold text-xs rounded-xl shadow-xs"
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

        {/* 6. SERVICE DIRECTORY SECTION */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h3 className="text-lg font-black text-[#061638]">
                {lang === 'ta' ? 'சேவைப் பட்டியல்' : 'Service Directory'}
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B]">
                {lang === 'ta'
                  ? 'தேவையான சேவையைத் தேர்ந்தெடுத்து உடனடியாக விண்ணப்பிக்கவும்'
                  : 'Search services, filter by category, and open any service directly'}
              </p>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder={lang === 'ta' ? 'சேவையைத் தேடுங்கள்...' : 'Search services...'}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F1F6FF] border border-slate-200 rounded-xl text-sm text-[#101D3A] placeholder-[#64748B] focus:outline-none focus:border-[#155EEF]"
              />
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCatSlug('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                selectedCatSlug === 'all'
                  ? 'bg-[#061638] text-white shadow-xs'
                  : 'bg-[#F1F6FF] text-[#64748B] hover:text-[#061638]'
              }`}
            >
              {lang === 'ta' ? 'அனைத்தும்' : 'All Categories'} ({services.length})
            </button>
            {categories.map((cat) => {
              const catSlug = cat.slug || cat.name;
              const style = getCategoryStyle(catSlug);
              const isSelected = selectedCatSlug === catSlug || selectedCatSlug === cat.name;
              return (
                <button
                  key={cat.id || catSlug}
                  type="button"
                  onClick={() => setSelectedCatSlug(catSlug)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#155EEF] text-white border-[#155EEF] shadow-xs'
                      : `${style.badgeBg} ${style.badgeText} ${style.badgeBorder} hover:opacity-90`
                  }`}
                >
                  {lang === 'ta' && cat.name_ta ? cat.name_ta : cat.name}
                </button>
              );
            })}
          </div>

          {/* Services Grid */}
          {filteredServices.length === 0 ? (
            <div className="p-8 text-center bg-[#F1F6FF] rounded-2xl border border-slate-200 text-sm text-[#64748B]">
              {lang === 'ta' ? 'தேடிய சேவை கிடைக்கவில்லை.' : 'No matching services found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredServices.map((srv) => {
                const catStyle = getCategoryStyle(srv.category_slug || srv.category_name);
                const loc = getLocalizedService(srv, lang);
                const feeNum = Number(srv.fee_amount || 0);
                return (
                  <div
                    key={srv.id}
                    className={`bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-all ${catStyle.accentBorder}`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${catStyle.badgeBg} ${catStyle.badgeText} ${catStyle.badgeBorder} truncate`}>
                          {srv.category_name || (lang === 'ta' ? 'பொது சேவை' : 'Service')}
                        </span>
                        <span className="text-xs font-black text-[#061638] bg-[#F1F6FF] px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
                          {feeNum > 0 ? `₹${feeNum.toFixed(0)}` : (lang === 'ta' ? 'இலவசம்' : 'Free')}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-sm sm:text-base text-[#101D3A] line-clamp-2">
                        {loc.title || srv.name}
                      </h4>
                      <p className="text-xs text-[#64748B] line-clamp-2">
                        {loc.description || srv.description}
                      </p>
                    </div>
                    <Link
                      to={`/apply/${srv.slug || srv.id}`}
                      className="inline-flex items-center justify-center space-x-2 w-full py-2.5 px-4 rounded-xl bg-[#061638] hover:bg-[#155EEF] text-white text-xs font-extrabold transition-colors"
                    >
                      <span>{lang === 'ta' ? 'சேவையைத் திற' : 'Open Service'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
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

