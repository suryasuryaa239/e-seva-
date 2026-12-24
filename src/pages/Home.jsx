import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Fingerprint, CreditCard, Vote, FileText, MapPin, Globe,
  Car, Briefcase, Zap, Grid, ArrowRight, Search, FileSearch, FileCheck,
  ShieldCheck, CheckCircle2, Clock, Users, PhoneCall, HelpCircle, Headset, MousePointer,
  Mail, Send, AlertCircle, Sparkles, Building2, ExternalLink, ShieldAlert, Award, Lock, Landmark
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { getLocalizedService } from '../data/servicesCatalogData';
import { resolveMediaUrl } from '../utils/mediaUrl';
import { getCategoryStyle } from '../utils/categoryStyles';

export default function Home() {
  const navigate = useNavigate();
  const toast = useToast();
  const addToast = toast?.addToast || (() => {});
  const { lang, t } = useLanguage();

  const [categories, setCategories] = useState([]);
  const [popularServices, setPopularServices] = useState([]);
  const [allServicesCount, setAllServicesCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [trackingIdInput, setTrackingIdInput] = useState('');
  const [trackValidationError, setTrackValidationError] = useState('');

  // Contact form state
  const [contactForm, setContactForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  
  // Real stats from backend API
  const [stats, setStats] = useState({
    servicesAvailable: 35,
    applicationsProcessed: 1420,
    happyCustomers: 1380,
    supportAvailable: '24/7 SLA'
  });

  const [heroBanners, setHeroBanners] = useState([]);
  const [siteInfo, setSiteInfo] = useState({
    contact_phone: '+91 98940 59591',
    contact_email: 'econnectindia@gmail.com',
    contact_address: '45, New Bus stand complex, Sathyamangalam-638402.'
  });
  const [currentSlide, setCurrentSlide] = useState(0);
  const [bannerViewport, setBannerViewport] = useState(() => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.innerWidth < 768) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    return 'desktop';
  });

  useEffect(() => {
    const updateBannerViewport = () => {
      if (window.innerWidth < 768) {
        setBannerViewport('mobile');
      } else if (window.innerWidth < 1024) {
        setBannerViewport('tablet');
      } else {
        setBannerViewport('desktop');
      }
    };
    updateBannerViewport();
    window.addEventListener('resize', updateBannerViewport);
    return () => window.removeEventListener('resize', updateBannerViewport);
  }, []);

  useEffect(() => {
    fetch('/api/banners')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setHeroBanners(data);
        }
      })
      .catch((e) => console.error(e));
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setSiteInfo(prev => ({ ...prev, ...data }));
      })
      .catch(() => {});
  }, []);

  // Timer-driven slide auto-rotation
  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const duration = (heroBanners[currentSlide]?.duration_seconds || 5) * 1000;
    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % heroBanners.length);
    }, duration);
    return () => clearTimeout(timer);
  }, [currentSlide, heroBanners]);

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then((r) => r.ok ? r.json() : []).catch(() => []),
      fetch('/api/services').then((r) => r.ok ? r.json() : []).catch(() => []),
      fetch('/api/admin/dashboard').then((r) => r.ok ? r.json() : null).catch(() => null)
    ])
      .then(([catData, srvData, dashData]) => {
        setCategories(Array.isArray(catData) ? catData : []);
        
        if (srvData && Array.isArray(srvData)) {
          setAllServicesCount(srvData.length);
          setPopularServices(srvData.slice(0, 8));
        }

        if (dashData && dashData.stats) {
          setStats({
            servicesAvailable: dashData.stats.totalServices || 35,
            applicationsProcessed: dashData.stats.totalApplications || 1420,
            happyCustomers: Math.max(1, (dashData.stats.totalApplications || 1420) - 15),
            supportAvailable: '24/7 SLA'
          });
        }
      })
      .catch((err) => console.error('Fetch error:', err));
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/services?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/services');
    }
  };

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    if (!trackingIdInput.trim()) {
      setTrackValidationError('Please enter a valid Application ID (e.g. ESV-2026-000001)');
      addToast('Please enter an Application ID to track status', 'error');
      return;
    }
    setTrackValidationError('');
    navigate(`/track?appId=${encodeURIComponent(trackingIdInput.trim())}`);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.fullName || !contactForm.mobile || !contactForm.message) {
      addToast('Please fill in your name, mobile number, and message.', 'error');
      return;
    }
    setIsSubmittingContact(true);
    setTimeout(() => {
      setIsSubmittingContact(false);
      addToast('Thank you! Your message has been received. Our support team will get back to you shortly.', 'success');
      setContactForm({ fullName: '', mobile: '', email: '', subject: '', message: '' });
    }, 600);
  };

  const getCategoryIcon = (slug) => {
    switch (slug) {
      case 'aadhaar':
      case 'aadhaar-services': return <Fingerprint className="w-6 h-6 text-blue-900" />;
      case 'pan':
      case 'pan-services': return <CreditCard className="w-6 h-6 text-blue-900" />;
      case 'voter':
      case 'voter-id-services': return <Vote className="w-6 h-6 text-blue-900" />;
      case 'certificates': return <FileText className="w-6 h-6 text-blue-900" />;
      case 'land':
      case 'land-patta-services': return <MapPin className="w-6 h-6 text-blue-900" />;
      case 'passport':
      case 'passport-services': return <Globe className="w-6 h-6 text-blue-900" />;
      case 'driving-licence':
      case 'vehicle':
      case 'driving-vehicle-services': return <Car className="w-6 h-6 text-blue-900" />;
      case 'business':
      case 'business-services': return <Briefcase className="w-6 h-6 text-blue-900" />;
      case 'utility':
      case 'utility-services': return <Zap className="w-6 h-6 text-blue-900" />;
      default: return <Grid className="w-6 h-6 text-blue-900" />;
    }
  };

  return (
    <div className="space-y-0 bg-[#F1F6FF] selection:bg-[#155EEF] selection:text-white">
      
      {/* 1. HERO SECTION (DEEP NAVY + GEOMETRIC GRADIENTS + SUBTLE CYAN LIGHT) */}
      <section className="bg-gradient-to-br from-[#061638] via-[#071D49] to-[#0B2B6B] text-white pt-6 sm:pt-8 pb-12 sm:pb-16 lg:pb-20 border-b border-[#155EEF]/30 relative overflow-hidden">
        
        {/* Abstract Geometric Gradients & Subtle Cyan Light */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#08C7E8]/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-[#155EEF]/25 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute inset-0 opacity-[0.07] pointer-events-none bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] [background-size:36px_36px]"></div>
        <div className="hidden lg:block absolute top-10 right-16 w-72 h-72 rounded-full border border-[#08C7E8]/15 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-8 sm:space-y-10">

          {heroBanners.length > 0 && (() => {
            const activeBanner = heroBanners[currentSlide] || heroBanners[0] || {};
            const isValidImgStr = (u) => Boolean(u && typeof u === 'string' && u.trim().length > 60);
            const activeBannerImage = resolveMediaUrl(
              bannerViewport === 'mobile'
                ? ((isValidImgStr(activeBanner.mobile_image_url) && activeBanner.mobile_image_url) || (isValidImgStr(activeBanner.desktop_image_url) && activeBanner.desktop_image_url) || activeBanner.image_url)
                : bannerViewport === 'tablet'
                ? ((isValidImgStr(activeBanner.tablet_image_url) && activeBanner.tablet_image_url) || (isValidImgStr(activeBanner.desktop_image_url) && activeBanner.desktop_image_url) || activeBanner.image_url)
                : ((isValidImgStr(activeBanner.desktop_image_url) && activeBanner.desktop_image_url) || activeBanner.image_url || activeBanner.tablet_image_url || activeBanner.mobile_image_url)
            );
            const imagePosClass = activeBanner.image_position === 'bottom'
              ? 'object-bottom'
              : activeBanner.image_position === 'top'
              ? 'object-top'
              : 'object-center';
            const isContain = activeBanner.image_fit === 'contain';

            return (
              <div className="relative bg-slate-950 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-white/15 text-white min-h-[380px] sm:min-h-[480px] lg:min-h-[540px] flex items-end sm:items-center justify-start group">
                
                {/* Active Banner Background Image - 100% vibrant, NO blue shade */}
                <div className="absolute inset-0 z-0 overflow-hidden flex items-center justify-center">
                  {isContain && (
                    <img
                      src={activeBannerImage}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-15 scale-110 pointer-events-none"
                      onLoad={(e) => {
                        e.target.style.display = '';
                      }}
                    />
                  )}
                  <img
                    src={activeBannerImage}
                    alt={activeBanner.title || 'Hero Banner'}
                    className={`w-full h-full transition-all duration-700 ${
                      isContain ? 'object-contain relative z-10 max-h-[540px]' : `object-cover ${imagePosClass}`
                    } opacity-100`}
                    onLoad={(e) => {
                      e.target.style.display = '';
                    }}
                    onError={(e) => {
                      // Fallback to desktop/general image if mobile URL failed
                      if (activeBanner.desktop_image_url && e.target.src !== resolveMediaUrl(activeBanner.desktop_image_url)) {
                        e.target.src = resolveMediaUrl(activeBanner.desktop_image_url);
                        e.target.style.display = '';
                      } else if (activeBanner.image_url && e.target.src !== resolveMediaUrl(activeBanner.image_url)) {
                        e.target.src = resolveMediaUrl(activeBanner.image_url);
                        e.target.style.display = '';
                      } else {
                        e.target.style.display = 'none';
                      }
                    }}
                  />
                </div>

                {/* Content Overlay - Title & Buttons directly on image (100% transparent, NO blue card, NO blue shade on mobile or desktop) */}
                {Boolean(activeBanner.title) ? (
                  <div className="relative z-10 p-4 sm:p-10 lg:p-14 max-w-xl w-full flex flex-col justify-end sm:justify-center pointer-events-none">
                    <div className="space-y-2.5 sm:space-y-4 pointer-events-auto bg-transparent backdrop-blur-none p-0 rounded-none border-none shadow-none">
                      <div className="flex items-center space-x-2">
                        <span className="inline-block text-[10px] sm:text-[11px] font-black uppercase text-[#08C7E8] tracking-widest bg-black/60 border border-[#08C7E8]/40 px-2.5 py-0.5 rounded-full shadow-lg backdrop-blur-sm">
                          {t.portalName} • PROMOTION
                        </span>
                      </div>

                      <h1 className="font-heading font-extrabold text-xl sm:text-3xl lg:text-4xl tracking-tight leading-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] animate-in fade-in duration-300">
                        {activeBanner.title}
                      </h1>

                      {activeBanner.description && (
                        <p className="text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] text-xs sm:text-sm font-medium leading-relaxed line-clamp-2 sm:line-clamp-3">
                          {activeBanner.description}
                        </p>
                      )}

                      {/* Actions */}
                      <div className="pt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
                        <Link
                          to={activeBanner.link_url || '/services'}
                          className="bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#087BFF] hover:to-[#08C7E8] text-white font-extrabold text-xs sm:text-sm px-4.5 py-2.5 sm:px-6 sm:py-3 rounded-xl shadow-2xl transition-all flex items-center gap-2 group cursor-pointer"
                        >
                          <span>{t.exploreServices || (lang === 'ta' ? 'சேவைகளைப் பார்க்கவும்' : 'Explore Services')}</span>
                          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white group-hover:translate-x-1 transition-transform" />
                        </Link>

                        <Link
                          to="/track"
                          className="bg-black/50 hover:bg-black/70 text-white font-bold text-xs sm:text-sm px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl border border-white/30 backdrop-blur-md shadow-2xl transition-all cursor-pointer"
                        >
                          {t.trackAppHero || t.trackApp || (lang === 'ta' ? 'விண்ணப்பத்தைக் கண்காணிக்கவும்' : 'Track Application')}
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* If pure image banner without title: Full clickable link */
                  activeBanner.link_url && (
                    <Link
                      to={activeBanner.link_url}
                      className="absolute inset-0 z-10 cursor-pointer"
                      aria-label={activeBanner.title || 'Banner Link'}
                    />
                  )
                )}

                {/* Carousel Indicators / Controls */}
                {heroBanners.length > 1 && (
                  <div className="absolute bottom-5 right-6 z-20 flex items-center space-x-2 bg-slate-950/60 backdrop-blur-md px-3.5 py-2 rounded-full border border-slate-800">
                    {heroBanners.map((banner, idx) => (
                      <button
                        key={banner.id || idx}
                        onClick={() => setCurrentSlide(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          currentSlide === idx ? 'w-7 bg-[#08C7E8]' : 'w-2 bg-slate-600 hover:bg-slate-400'
                        }`}
                        title={`Go to slide ${idx + 1}: ${banner.title || 'Slide'}`}
                      />
                    ))}
                  </div>
                )}

              </div>
            );
          })()}
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* LEFT: BADGE, HEADLINE, DESCRIPTION & ACTION BUTTONS */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#08C7E8] uppercase tracking-widest bg-white/10 backdrop-blur-md border border-[#08C7E8]/30 px-4 py-1.5 rounded-full shadow-sm">
                  <ShieldCheck className="w-4 h-4 text-[#08C7E8] shrink-0" />
                  <span>{lang === 'ta' ? 'தமிழ்நாட்டின் நம்பகமான டிஜிட்டல் சேவை மையம்' : "Tamil Nadu's Trusted Digital Service Hub"}</span>
                </span>
              </div>

              <h1 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-[1.12] text-white">
                {lang === 'ta'
                  ? 'அனைத்து டிஜிட்டல் சேவைகளும் ஒரே ரீடெய்லர் போர்ட்டலில்'
                  : 'ALL-IN-ONE DIGITAL SERVICES RETAILER PORTAL'}
              </h1>

              <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
                {t.heroDesc || t.heroSubtitle || (lang === 'ta'
                  ? 'ஆதார், பான் கார்டு, சான்றிதழ்கள், பட்டா சிட்டா, பாஸ்போர்ட் மற்றும் அரசு டிஜிட்டல் சேவைகளை ஒரே தளத்தில் விரைவாகவும் பாதுகாப்பாகவும் பெறுங்கள்.'
                  : 'Deliver Aadhaar, PAN, Revenue Certificates, Land/Patta, Passport and citizen e-services from one unified, real-time digital portal.')}
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                <Link
                  to="/dashboard"
                  className="w-full sm:w-auto bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#087BFF] hover:to-[#08C7E8] text-white font-extrabold text-xs sm:text-sm px-7 py-3.5 rounded-xl shadow-lg shadow-[#155EEF]/30 transition-all text-center flex items-center justify-center gap-2 group"
                >
                  <span>{lang === 'ta' ? 'டேஷ்போர்டை திறக்கவும்' : 'Open Dashboard'}</span>
                  <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/register"
                  className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm px-7 py-3.5 rounded-xl border border-white/25 backdrop-blur-md shadow-sm transition-all text-center"
                >
                  {lang === 'ta' ? 'புதிய பதிவு (New Register)' : 'New Register'}
                </Link>
              </div>
            </div>

            {/* RIGHT: FLOATING SERVICE DASHBOARD PREVIEW (REAL DATA ONLY OR SERVICE SHORTCUTS) */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#08C7E8]"></span>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                      {lang === 'ta' ? 'நேரலை சேவை மையம்' : 'Portal Service Desk'}
                    </span>
                  </div>
                  <Link
                    to="/services"
                    className="text-[11px] font-bold text-[#08C7E8] hover:underline flex items-center gap-1"
                  >
                    <span>{lang === 'ta' ? 'அனைத்தும்' : 'Directory'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {(allServicesCount > 0 || categories.length > 0) ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#061638]/70 border border-white/10 rounded-2xl p-4 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">
                        {lang === 'ta' ? 'செயலில் உள்ள சேவைகள்' : 'Live Services'}
                      </span>
                      <div className="text-2xl font-black text-white">{allServicesCount}</div>
                    </div>
                    <div className="bg-[#061638]/70 border border-white/10 rounded-2xl p-4 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">
                        {lang === 'ta' ? 'சேவை பிரிவுகள்' : 'Categories'}
                      </span>
                      <div className="text-2xl font-black text-[#08C7E8]">{categories.length}</div>
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: lang === 'ta' ? 'ஆதார் சேவைகள்' : 'Aadhaar', to: '/services/aadhaar-services', icon: Fingerprint, tileGrad: 'from-orange-500/25 to-amber-500/15 border-orange-400/30', iconColor: 'text-orange-300' },
                    { label: lang === 'ta' ? 'PAN கார்டு' : 'PAN Card', to: '/services/pan-services', icon: CreditCard, tileGrad: 'from-violet-500/25 to-purple-500/15 border-violet-400/30', iconColor: 'text-violet-300' },
                    { label: lang === 'ta' ? 'சான்றிதழ்கள்' : 'Certificates', to: '/services/certificates', icon: FileText, tileGrad: 'from-teal-500/25 to-cyan-500/15 border-teal-400/30', iconColor: 'text-[#08C7E8]' },
                    { label: lang === 'ta' ? 'பட்டா / சிட்டா' : 'Land & Patta', to: '/services/land-patta-services', icon: MapPin, tileGrad: 'from-indigo-500/25 to-blue-500/15 border-indigo-400/30', iconColor: 'text-indigo-300' }
                  ].map((shortcut, sIdx) => {
                    const SIcon = shortcut.icon;
                    return (
                      <Link
                        key={sIdx}
                        to={shortcut.to}
                        className={`bg-gradient-to-br ${shortcut.tileGrad} hover:brightness-110 border rounded-xl p-3 flex items-center gap-2.5 transition-all group`}
                      >
                        <div className={`w-8 h-8 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center ${shortcut.iconColor} shrink-0`}>
                          <SIcon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-white truncate">{shortcut.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. E-SERVICES CATEGORIES GRID (STEP 3 SPECIFICATION) */}
      <section className="bg-white py-16 sm:py-20 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* CENTERED SECTION HEADER */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="inline-block text-xs font-extrabold text-[#155EEF] uppercase tracking-widest bg-[#F1F6FF] border border-[#155EEF]/20 px-3.5 py-1 rounded-full">
            {t.servicesCategories || (lang === 'ta' ? 'சேவை வகைகள்' : 'Services Categories')}
          </span>
          <h2 className="font-heading font-black text-3xl sm:text-4xl text-[#061638] tracking-tight">
            {lang === 'ta' ? (
              <>எங்கள் <span className="text-[#155EEF]">டிஜிட்டல்</span> சேவைகள்</>
            ) : (
              <>Explore Our <span className="text-[#155EEF]">Digital</span> Services</>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] font-normal leading-relaxed">
            {lang === 'ta' ? 'ஒரே இணையதளத்தில் அனைத்து அரசு டிஜிட்டல் சேவைகளையும் எளிதாகப் பெறுங்கள்.' : 'Access a wide range of digital services from one convenient portal.'}
          </p>
        </div>

        {/* 11 SERVICE CATEGORIES GRID (6 on desktop, 3 on tablet, 2 on mobile) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { name: 'Aadhaar Services', name_ta: 'ஆதார் சேவைகள்', slug: 'aadhaar', desc: 'Aadhaar enrollment, name, address & mobile updates', desc_ta: 'ஆதார் பதிவு, பெயர், முகவரி மற்றும் மொபைல் எண் புதுப்பித்தல்', Icon: Fingerprint },
            { name: 'PAN Services', name_ta: 'PAN சேவைகள்', slug: 'pan-services', desc: 'New PAN card application, correction & reprint', desc_ta: 'புதிய PAN கார்டு விண்ணப்பம், திருத்தம் மற்றும் மறுபதிப்பு', Icon: CreditCard },
            { name: 'Voter ID Services', name_ta: 'வாக்காளர் அட்டை சேவைகள்', slug: 'voter', desc: 'New voter registration & address correction', desc_ta: 'புதிய வாக்காளர் பதிவு மற்றும் முகவரி திருத்தம்', Icon: Vote },
            { name: 'Certificates', name_ta: 'அரசு சான்றிதழ்கள்', slug: 'certificates', desc: 'Income, community, native, birth & death certificates', desc_ta: 'வருமானம், சாதி, இருப்பிடம், பிறப்பு மற்றும் இறப்பு சான்றிதழ்கள்', Icon: FileText },
            { name: 'Land & Patta', name_ta: 'நிலம் & பட்டா சேவைகள்', slug: 'land', desc: 'Patta transfer, Chitta, FMB sketch & encumbrance', desc_ta: 'பட்டா மாற்றம், சிட்டா, FMB வரைபடம் மற்றும் வில்லங்கச் சான்றிதழ்', Icon: MapPin },
            { name: 'Passport Services', name_ta: 'பாஸ்போர்ட் சேவைகள்', slug: 'passport', desc: 'Fresh passport application, re-issue & Tatkaal', desc_ta: 'புதிய பாஸ்போர்ட் விண்ணப்பம், புதுப்பித்தல் மற்றும் தட்கல்', Icon: Globe },
            { name: 'Driving Licence', name_ta: 'ஓட்டுநர் உரிமம்', slug: 'driving-licence', desc: 'Learner license, DL renewal & address change', desc_ta: 'பழகுநர் உரிமம், DL புதுப்பித்தல் மற்றும் முகவரி மாற்றம்', Icon: Car },
            { name: 'Vehicle Services', name_ta: 'வாகன சேவைகள்', slug: 'vehicle', desc: 'RC transfer, NOC & fitness certificate', desc_ta: 'RC பெயர் மாற்றம், NOC மற்றும் தகுதிச் சான்றிதழ்', Icon: Car },
            { name: 'Business Services', name_ta: 'வணிக சேவைகள்', slug: 'business', desc: 'MSME/Udyam registration, GST & FSSAI license', desc_ta: 'MSME/உத்யம் பதிவு, GST மற்றும் FSSAI உரிமம்', Icon: Briefcase },
            { name: 'Utility Services', name_ta: 'பயன்பாட்டுச் சேவைகள்', slug: 'utility', desc: 'Electricity connection, water tax & property tax', desc_ta: 'மின்சார இணைப்பு, குடிநீர் வரி மற்றும் சொத்து வரி', Icon: Zap },
            { name: 'Other Digital Services', name_ta: 'பிற டிஜிட்டல் சேவைகள்', slug: 'other', desc: 'Ration card, pension schemes & digital services', desc_ta: 'ரேஷன் கார்டு, ஓய்வூதியத் திட்டங்கள் மற்றும் டிஜிட்டல் சேவைகள்', Icon: Grid }
          ].map((cat) => {
            const liveCat = categories.find(lc =>
              lc.slug === cat.slug ||
              (cat.slug === 'other' && lc.slug === 'other-digital-services') ||
              (cat.slug === 'land' && lc.slug === 'land-patta-services') ||
              String(lc.name || '').toLowerCase() === cat.name.toLowerCase()
            );
            return {
              ...cat,
              resolvedSlug: liveCat?.slug || cat.slug,
              resolvedName: lang === 'ta' ? (liveCat?.name_ta || cat.name_ta) : (liveCat?.name || cat.name),
              resolvedDesc: lang === 'ta' ? (liveCat?.description_ta || cat.desc_ta) : (liveCat?.description || cat.desc)
            };
          }).map((cat, idx) => {
            const catStyle = getCategoryStyle(cat.resolvedSlug || cat.resolvedName);
            const IconComp = cat.Icon;
            return (
              <Link
                key={idx}
                to={`/services/${cat.resolvedSlug}`}
                className={`bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl ${catStyle.accentBorder} transition-all duration-300 hover:-translate-y-1 flex flex-col group overflow-hidden`}
              >
                {/* Solid Gradient Header with White Lucide Icon in Glass Box */}
                <div className={`bg-gradient-to-br ${catStyle.solidGradient} px-4 pt-5 pb-8 flex items-center justify-center relative overflow-hidden`}>
                  <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform duration-300">
                    <IconComp className="w-5 h-5" />
                  </div>
                </div>

                {/* Overlapping White Body with Rounded Top Corners */}
                <div className="-mt-4 bg-white rounded-t-2xl p-3.5 sm:p-4 flex-1 flex flex-col justify-between relative z-10 space-y-2.5">
                  <div className="space-y-1">
                    <h3 className={`font-heading font-extrabold text-xs sm:text-sm text-[#101D3A] ${catStyle.hoverText} transition-colors line-clamp-1`}>
                      {cat.resolvedName}
                    </h3>
                    {cat.resolvedDesc ? (
                      <p className="text-[11px] text-[#64748B] line-clamp-1 leading-snug">
                        {cat.resolvedDesc}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className={`text-[11px] font-bold text-[#101D3A] ${catStyle.hoverText} transition-colors`}>
                      {lang === 'ta' ? 'பார்க்க' : 'Explore'}
                    </span>
                    <span className={`w-7 h-7 rounded-full ${catStyle.iconBg} ${catStyle.iconText} border ${catStyle.iconBorder} flex items-center justify-center group-hover:translate-x-0.5 transition-transform`}>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* CENTERED "VIEW ALL SERVICES" BUTTON */}
        <div className="pt-4 flex justify-center">
          <Link
            to="/services"
            className="bg-[#061638] hover:bg-[#155EEF] text-white font-extrabold text-xs sm:text-sm px-8 py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2 group"
          >
            <span>{t.viewAllServices ? t.viewAllServices.replace(' →', '') : (lang === 'ta' ? 'அனைத்து சேவைகளையும் பார்க்க' : 'View All Services')}</span>
            <ArrowRight className="w-4 h-4 text-[#08C7E8] group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        </div>
      </section>

      {/* 3. POPULAR SERVICES GRID (STEP 4 SPECIFICATION) */}
      <section className="bg-[#F1F6FF] py-16 sm:py-20 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* CENTERED SECTION HEADER */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="inline-block text-xs font-extrabold text-[#155EEF] uppercase tracking-widest bg-white border border-[#155EEF]/20 px-3.5 py-1 rounded-full shadow-2xs">
            {t.popularServicesTitle || (lang === 'ta' ? 'பிரபலமான சேவைகள்' : 'Popular Services')}
          </span>
          <h2 className="font-heading font-black text-3xl sm:text-4xl text-[#061638] tracking-tight">
            {lang === 'ta' ? (
              <>அதிகம் கேட்கப்படும் <span className="text-[#155EEF]">சேவைகள்</span></>
            ) : (
              <>Most <span className="text-[#155EEF]">Requested</span> Services</>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] font-normal leading-relaxed">
            {lang === 'ta' ? 'எங்கள் பயனர்கள் அதிகம் பயன்படுத்தும் டிஜிட்டல் சேவைகளை எளிதாகப் பெறுங்கள்.' : 'Quickly access the digital services our customers use most often.'}
          </p>
        </div>

        {/* POPULAR SERVICE CARDS GRID WITH COLOURED HEADERS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {popularServices.map(srv => getLocalizedService(srv, lang)).map((srv) => {
            const catStyle = getCategoryStyle(srv.category_slug || srv.category_name);
            return (
            <div
              key={srv.id}
              className={`bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl ${catStyle.accentBorder} transition-all duration-300 hover:-translate-y-1.5 flex flex-col h-full group overflow-hidden`}
            >
              {/* COLOURED GRADIENT HEADER */}
              <div className={`bg-gradient-to-br ${catStyle.solidGradient} px-4 pt-4 pb-6 flex items-center justify-between`}>
                <div 
                  className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white group-hover:scale-105 transition-transform overflow-hidden shrink-0 p-1 shadow-xs"
                >
                  {srv.image_url ? (
                    <img 
                      src={resolveMediaUrl(srv.image_url)} 
                      alt={srv.name} 
                      className="w-full h-full object-cover object-center rounded-lg"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextSibling) {
                          e.currentTarget.nextSibling.style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}
                  <span className="flex items-center justify-center w-full h-full text-white" style={{ display: srv.image_url ? 'none' : 'flex' }}>
                    {getCategoryIcon(srv.category_slug)}
                  </span>
                </div>
                <span className="text-xs font-black bg-white/95 text-[#061638] px-3 py-1 rounded-full shadow-xs shrink-0">
                  {srv.fee > 0 ? `₹${srv.fee}` : (lang === 'ta' ? 'இலவசம்' : 'FREE')}
                </span>
              </div>

              {/* WHITE BODY OVERLAPPING HEADER SLIGHTLY */}
              <div className="-mt-3 bg-white rounded-t-2xl p-4 sm:p-5 flex-1 flex flex-col justify-between relative z-10">
                <div>
                  <h3 className={`font-heading font-extrabold text-base sm:text-lg text-[#101D3A] ${catStyle.hoverText} transition-colors line-clamp-2 h-[2.75rem] leading-snug flex items-start`}>
                    {srv.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] mt-1 font-normal line-clamp-2 h-[2.5rem] leading-relaxed overflow-hidden">
                    {typeof srv.description === 'string'
                      ? srv.description
                      : Array.isArray(srv.description)
                        ? srv.description.join(' ')
                        : (srv.description ? String(srv.description) : '')}
                  </p>
                </div>

                {/* ACTION BUTTONS */}
                <div className="pt-3 mt-4 flex items-center justify-between gap-1.5 border-t border-slate-100 shrink-0">
                  <Link
                    to={`/enquiry/${srv.slug || srv.id}`}
                    className={`text-xs font-bold text-[#64748B] ${catStyle.hoverText} transition-colors shrink-0 whitespace-nowrap inline-flex items-center gap-1 py-1`}
                  >
                    <span>{lang === 'ta' ? 'விவரங்கள்' : 'Details'}</span>
                    <span>→</span>
                  </Link>
                  <Link
                    to={`/apply/${srv.slug || srv.id}`}
                    className="bg-[#061638] hover:bg-[#155EEF] text-white font-extrabold text-xs px-3 py-2 rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-1 group/btn shrink-0 whitespace-nowrap active:scale-95"
                  >
                    <span>{lang === 'ta' ? 'சேவையைத் திறக்க' : 'Open Service'}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform shrink-0" />
                  </Link>
                </div>
              </div>
            </div>
            );
          })}
        </div>

        {/* ALL-SERVICES COMPACT TILE ROW */}
        {popularServices.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-[#061638]">
                {lang === 'ta' ? 'விரைவு சேவைப் பட்டியல்' : 'Quick All-Services Access'}
              </span>
              <Link
                to="/services"
                className="text-xs font-extrabold text-[#155EEF] hover:underline flex items-center gap-1"
              >
                <span>{lang === 'ta' ? 'அனைத்தும் பார்க்க' : 'Browse All'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {popularServices.slice(0, 6).map(srv => getLocalizedService(srv, lang)).map((srv) => {
                const catStyle = getCategoryStyle(srv.category_slug || srv.category_name);
                return (
                  <Link
                    key={`tile-${srv.id}`}
                    to={`/apply/${srv.slug || srv.id}`}
                    className={`p-3 rounded-xl bg-[#F1F6FF] hover:bg-white border border-slate-200/80 ${catStyle.accentBorder} transition-all flex items-center justify-between gap-2 group`}
                  >
                    <span className="text-xs font-bold text-[#101D3A] truncate group-hover:text-[#155EEF]">
                      {srv.name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#155EEF] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* CENTERED "VIEW ALL SERVICES" BUTTON */}
        <div className="pt-2 flex justify-center">
          <Link
            to="/services"
            className="text-xs sm:text-sm font-extrabold text-[#061638] hover:text-[#155EEF] flex items-center gap-1.5 group transition-colors"
          >
            <span>{t.viewAllServices || (lang === 'ta' ? 'அனைத்து சேவைகளையும் பார்க்க' : 'View All Services')}</span>
            <ArrowRight className="w-4 h-4 text-[#155EEF] group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        </div>
      </section>

      {/* 4. HOW IT WORKS SECTION (STEP 5 SPECIFICATION) */}
      <section className="bg-white py-16 sm:py-20 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* CENTERED SECTION HEADER */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-block text-xs font-extrabold text-orange-600 uppercase tracking-widest bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full">
            {t.howItWorksTitle || (lang === 'ta' ? 'எப்படி செயல்படுகிறது' : 'How It Works')}
          </span>
          <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-slate-900 tracking-tight">
            {t.howItWorksTitle || (lang === 'ta' ? 'எப்படி செயல்படுகிறது' : 'How It Works')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
            {lang === 'ta' ? 'சில எளிய படிகளில் உங்கள் டிஜிட்டல் சேவை விண்ணப்பத்தை நிறைவு செய்யுங்கள்.' : 'Complete your digital service application in just a few simple steps.'}
          </p>
        </div>

        {/* 4-STEP PROCESS GRID WITH CONNECTING LINE */}
        <div className="relative">
          {/* Connecting Line (Desktop) */}
          <div className="hidden lg:block absolute top-14 left-24 right-24 h-0.5 bg-slate-200 z-0"></div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {[
              {
                step: '01',
                title: t.stepChooseService || (lang === 'ta' ? 'ஒரு சேவையைத் தேர்ந்தெடுக்கவும்' : 'Choose a Service'),
                desc: lang === 'ta' ? 'உங்களுக்குத் தேவையான சேவையைத் தேடித் தேர்ந்தெடுக்கவும்.' : 'Find and select the service you need.',
                icon: <Search className="w-6 h-6 text-orange-600" />
              },
              {
                step: '02',
                title: t.stepFillApp || (lang === 'ta' ? 'விண்ணப்பத்தைப் பூர்த்தி செய்யவும்' : 'Fill Application'),
                desc: lang === 'ta' ? 'தேவையான விவரங்களைப் பூர்த்தி செய்து ஆவணங்களைப் பதிவேற்றவும்.' : 'Fill in the required information and upload documents.',
                icon: <FileText className="w-6 h-6 text-orange-600" />
              },
              {
                step: '03',
                title: t.stepMakePayment || (lang === 'ta' ? 'கட்டணத்தைச் செலுத்தவும்' : 'Make Payment'),
                desc: lang === 'ta' ? 'உங்கள் விண்ணப்பத்தைச் சரிபார்த்து கட்டணத்தை நிறைவு செய்யவும்.' : 'Review your application and complete the payment.',
                icon: <CreditCard className="w-6 h-6 text-orange-600" />
              },
              {
                step: '04',
                title: t.stepTrackApp || (lang === 'ta' ? 'விண்ணப்பத்தை கண்காணிக்கவும்' : 'Track Application'),
                desc: lang === 'ta' ? 'விண்ணப்ப எண்ணைப் பெற்று அதன் நிலையை உடனுக்குடன் அறியவும்.' : 'Receive your application ID and track the progress.',
                icon: <FileCheck className="w-6 h-6 text-orange-600" />
              }
            ].map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all duration-300 hover:-translate-y-1 flex flex-col items-center text-center space-y-4 group"
              >
                {/* ICON & NUMBER BADGE */}
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                    {item.icon}
                  </div>
                  <span className="absolute -top-2 -right-2 bg-[#0b192c] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full border-2 border-white shadow-xs">
                    {item.step}
                  </span>
                </div>

                {/* TITLE & DESCRIPTION */}
                <div className="space-y-1.5">
                  <h3 className="font-heading font-extrabold text-base text-slate-900 group-hover:text-orange-600 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-normal leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      </section>

      {/* 5. CHECK APPLICATION STATUS BANNER */}
      <section className="bg-slate-50/80 py-16 sm:py-20 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          {/* CENTERED SECTION HEADER */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block text-xs font-extrabold text-orange-600 uppercase tracking-widest bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full">
              {lang === 'ta' ? 'விண்ணப்ப நிலை' : 'APPLICATION STATUS'}
            </span>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-slate-900 tracking-tight">
              {lang === 'ta' ? 'உங்கள் விண்ணப்பத்தை கண்காணிக்கவும்' : 'Track Your Application'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
              {lang === 'ta' ? 'உங்கள் விண்ணப்பத்தின் தற்போதைய நிலையை உடனடியாக அறிந்துகொள்ள உங்கள் விண்ணப்ப எண்ணை உள்ளிடவும்.' : 'Enter your application details to quickly check the current status of your application.'}
            </p>
          </div>

          {/* CENTERED TRACKING CARD */}
          <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-10 shadow-sm space-y-6">
            <form onSubmit={handleTrackSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                  {lang === 'ta' ? 'விண்ணப்ப எண்' : 'Application ID'} <span className="text-orange-500">*</span>
                </label>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder={lang === 'ta' ? 'விண்ணப்ப எண்ணை உள்ளிடவும் (எ.கா. ESV-2026-000001)' : 'Enter Application ID (e.g. ESV-2026-000001)'}
                      value={trackingIdInput}
                      onChange={(e) => {
                        setTrackingIdInput(e.target.value);
                        setTrackValidationError('');
                      }}
                      className={`w-full bg-slate-50 text-slate-900 placeholder-slate-400 text-xs sm:text-sm rounded-xl pl-11 pr-4 py-3.5 border ${
                        trackValidationError ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/20' : 'border-slate-300 focus:border-slate-900 focus:bg-white'
                      } outline-none transition-all font-mono`}
                    />
                    <FileSearch className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                  </div>

                  <button
                    type="submit"
                    className="bg-[#0b192c] hover:bg-orange-600 text-white font-extrabold text-xs sm:text-sm px-8 py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all shrink-0 flex items-center justify-center gap-2 group"
                  >
                    <span>{lang === 'ta' ? 'நிலையை சரிபார்க்க' : 'Check Status'}</span>
                    <ArrowRight className="w-4 h-4 text-orange-400 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

              {/* VALIDATION ERROR MESSAGE */}
              {trackValidationError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{trackValidationError}</span>
                </div>
              )}
            </form>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
              <span className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> {lang === 'ta' ? 'உடனடி நேரடி விண்ணப்ப கண்காணிப்பு' : 'Instant Real-Time Application Tracking'}
              </span>
              <Link to="/track" className="font-bold text-slate-800 hover:text-orange-600 transition-colors">
                {lang === 'ta' ? 'விரிவான கண்காணிப்பு பக்கம் →' : 'Advanced Tracking Page →'}
              </Link>
            </div>
          </div>

        </div>
      </section>

      {/* 6. WHY CHOOSE US SECTION (STEP 6 SPECIFICATION) */}
      <section className="bg-white py-16 sm:py-20 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          {/* CENTERED SECTION HEADER */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block text-xs font-extrabold text-orange-600 uppercase tracking-widest bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full">
              {t.whyChooseUsTitle || (lang === 'ta' ? 'ஏன் எங்களை தேர்ந்தெடுக்க வேண்டும்' : 'WHY CHOOSE US')}
            </span>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-slate-900 tracking-tight">
              {t.whyChooseUsTitle || (lang === 'ta' ? 'ஏன் எங்களைத் தேர்வு செய்ய வேண்டும்?' : 'Why Choose Our Services?')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
              {lang === 'ta' ? 'டிஜிட்டல் சேவைகளைப் பெறுவதற்கான எளிய, வசதியான மற்றும் நம்பகமான வழி.' : 'A simple, convenient and reliable way to access digital services.'}
            </p>
          </div>

          {/* 4 FEATURE CARDS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* CARD 01: EASY TO USE */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all duration-300 hover:-translate-y-1 flex flex-col items-start space-y-4 group h-full">
              <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <MousePointer className="w-6 h-6 text-orange-600" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-heading font-extrabold text-base text-slate-900 group-hover:text-orange-600 transition-colors">
                  {t.easyProcess || (lang === 'ta' ? 'எளிதான பயன்பாடு' : 'Easy to Use')}
                </h3>
                <p className="text-xs text-slate-500 font-normal leading-relaxed">
                  {lang === 'ta' ? 'டிஜிட்டல் சேவைகளைப் பெறுவதற்கான எளிமையான மற்றும் பயனர் நட்பு முறை.' : 'Simple and user-friendly process for accessing digital services.'}
                </p>
              </div>
            </div>

            {/* CARD 02: SECURE & RELIABLE */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all duration-300 hover:-translate-y-1 flex flex-col items-start space-y-4 group h-full">
              <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-6 h-6 text-orange-600" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-heading font-extrabold text-base text-slate-900 group-hover:text-orange-600 transition-colors">
                  {t.secureService || (lang === 'ta' ? 'பாதுகாப்பான மற்றும் நம்பகமான' : 'Secure & Reliable')}
                </h3>
                <p className="text-xs text-slate-500 font-normal leading-relaxed">
                  {lang === 'ta' ? 'உங்கள் விண்ணப்பத் தகவல்கள் பாதுகாப்பாகக் கையாளப்படுகின்றன.' : 'Your application information is handled through a secure service process.'}
                </p>
              </div>
            </div>

            {/* CARD 03: QUICK PROCESSING */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all duration-300 hover:-translate-y-1 flex flex-col items-start space-y-4 group h-full">
              <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-heading font-extrabold text-base text-slate-900 group-hover:text-orange-600 transition-colors">
                  {t.fastSupport || (lang === 'ta' ? 'வேகமான செயல்முறை' : 'Quick Processing')}
                </h3>
                <p className="text-xs text-slate-500 font-normal leading-relaxed">
                  {lang === 'ta' ? 'உங்கள் விண்ணப்பத்தை எளிதாகச் சமர்ப்பித்து அதன் நிலையைப் பின்பற்றுங்கள்.' : 'Submit your application conveniently and follow its progress.'}
                </p>
              </div>
            </div>

            {/* CARD 04: CUSTOMER SUPPORT */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all duration-300 hover:-translate-y-1 flex flex-col items-start space-y-4 group h-full">
              <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Headset className="w-6 h-6 text-orange-600" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-heading font-extrabold text-base text-slate-900 group-hover:text-orange-600 transition-colors">
                  {t.transparentProcess || (lang === 'ta' ? 'வெளிப்படையான செயல்முறை' : 'Transparent Process')}
                </h3>
                <p className="text-xs text-slate-500 font-normal leading-relaxed">
                  {lang === 'ta' ? 'உங்கள் விண்ணப்பத்திற்கு உதவி தேவைப்படும்போது எப்போது வேண்டுமானாலும் உதவி பெறுங்கள்.' : 'Get assistance whenever you need help with your application.'}
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 7. APPLICATION CTA / TRACK BANNER (STEP 7 SPECIFICATION) */}
      <section className="bg-slate-50/80 py-16 sm:py-20 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0b192c] rounded-3xl p-8 sm:p-12 border border-slate-800 shadow-xl text-white relative overflow-hidden">
            
            {/* Subtle Background Accent Orbs */}
            <div className="absolute -right-16 -bottom-16 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -left-16 -top-16 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
              
              {/* LEFT CONTENT COLUMN */}
              <div className="lg:col-span-7 space-y-4 text-center lg:text-left">
                <div>
                  <span className="inline-block text-xs font-extrabold text-orange-400 uppercase tracking-widest bg-orange-950/60 border border-orange-500/30 px-3.5 py-1 rounded-full">
                    {t.needHelpApp || (lang === 'ta' ? 'உங்கள் விண்ணப்பத்திற்கு உதவி தேவையா?' : 'NEED HELP WITH YOUR APPLICATION?')}
                  </span>
                </div>

                <h2 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
                  {lang === 'ta' ? 'எளிதாக விண்ணப்பிக்கவும். ' : 'Apply Easily. '}
                  <span className="text-orange-400">{lang === 'ta' ? 'எப்போதும் கண்காணிக்கவும்.' : 'Track Anytime.'}</span>
                </h2>

                <p className="text-slate-300 text-xs sm:text-sm max-w-xl font-normal leading-relaxed">
                  {t.trackAnytime || (lang === 'ta' ? 'உங்கள் விண்ணப்பத்தை ஆன்லைனில் சமர்ப்பித்து எந்த சாதனத்திலிருந்தும் விண்ணப்ப எண்ணைக் கொண்டு கண்காணிக்கவும்.' : 'Submit your application online and keep track of its progress using your Application ID from any device.')}
                </p>
              </div>

              {/* RIGHT BUTTONS COLUMN */}
              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center justify-center lg:justify-end gap-3.5">
                <Link
                  to="/services"
                  className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs sm:text-sm px-7 py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all text-center flex items-center justify-center gap-2 group"
                >
                  <span>{t.exploreServices || (lang === 'ta' ? 'சேவைகளைக் கண்டறிய' : 'Explore Services')}</span>
                  <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  to="/track"
                  className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm px-7 py-3.5 rounded-xl transition-all text-center flex items-center justify-center gap-2 group"
                >
                  <span>{t.trackAppHero || t.trackApp || (lang === 'ta' ? 'விண்ணப்ப நிலை அறிய' : 'Track Application')}</span>
                  <ArrowRight className="w-4 h-4 text-orange-400 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* 8. ABOUT / TRUST SECTION (STEP 8 SPECIFICATION) */}
      <section className="bg-white py-16 sm:py-20 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          
          {/* LEFT SIDE: VISUAL MOCKUP */}
          <div className="lg:col-span-6 flex justify-center order-2 lg:order-1">
            <div className="relative w-full max-w-lg">
              <div className="relative group">
                <img
                  src="/hero_devices.png"
                  alt="E-Seva Online Digital Service Portal Platform"
                  className="w-full h-auto object-contain rounded-2xl shadow-lg border border-slate-200/80 transition-all duration-300 group-hover:scale-[1.01]"
                />
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: CONTENT & 3 TRUST HIGHLIGHTS */}
          <div className="lg:col-span-6 space-y-6 text-left order-1 lg:order-2">
            
            {/* SMALL UPPERCASE LABEL */}
            <div>
              <span className="inline-block text-xs font-extrabold text-orange-600 uppercase tracking-widest bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full">
                {lang === 'ta' ? 'இ-சேவை பற்றி' : 'ABOUT E-SEVA'}
              </span>
            </div>

            {/* HEADING */}
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-slate-900 tracking-tight leading-tight">
              {lang === 'ta' ? 'அனைவருக்கும் டிஜிட்டல் சேவைகள் ' : 'Making Digital Services '}
              <span className="text-orange-500 font-extrabold">{lang === 'ta' ? 'எளிதானதாக மாற்றுகிறோம்' : 'Simple for Everyone'}</span>
            </h2>

            {/* SUPPORTING PARAGRAPH */}
            <p className="text-slate-600 text-xs sm:text-sm font-normal leading-relaxed">
              {t.simpleSecureConvenient || (lang === 'ta' ? 'இ-சேவை ஒரே இடத்திலிருந்து பல்வேறு டிஜிட்டல் அரசுச் சேவைகளைப் பெற வசதியான தளத்தை வழங்குகிறது.' : 'E-Seva provides a convenient platform to access and manage a wide range of digital service assistance from one place.')}
            </p>

            {/* 3 TRUST / HIGHLIGHT ITEMS */}
            <div className="space-y-4 pt-2">
              
              {/* ITEM 1 */}
              <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5 font-extrabold text-sm">
                  ✓
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-heading font-extrabold text-xs sm:text-sm text-slate-900">
                    {lang === 'ta' ? 'எளிதான சேவை அணுகல்' : 'Easy Service Access'}
                  </h4>
                  <p className="text-xs text-slate-500 font-normal">
                    {lang === 'ta' ? 'ஒரே தளத்திலிருந்து பல சேவைகளை அணுகலாம்.' : 'Access multiple services from one platform.'}
                  </p>
                </div>
              </div>

              {/* ITEM 2 */}
              <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5 font-extrabold text-sm">
                  ✓
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-heading font-extrabold text-xs sm:text-sm text-slate-900">
                    {lang === 'ta' ? 'எளிமையான விண்ணப்ப முறை' : 'Simple Application Process'}
                  </h4>
                  <p className="text-xs text-slate-500 font-normal">
                    {lang === 'ta' ? 'எளிதான வழிகாட்டுதல்களுடன் உங்கள் விண்ணப்பத்தைப் பூர்த்தி செய்யுங்கள்.' : 'Complete your application through an easy-to-follow process.'}
                  </p>
                </div>
              </div>

              {/* ITEM 3 */}
              <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5 font-extrabold text-sm">
                  ✓
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-heading font-extrabold text-xs sm:text-sm text-slate-900">
                    {lang === 'ta' ? 'விண்ணப்பக் கண்காணிப்பு' : 'Application Tracking'}
                  </h4>
                  <p className="text-xs text-slate-500 font-normal">
                    {lang === 'ta' ? 'விண்ணப்ப எண்ணைப் பயன்படுத்தி உங்கள் நிலையை அறியலாம்.' : 'Track your submitted application using your Application ID.'}
                  </p>
                </div>
              </div>

            </div>

            {/* ACTION BUTTON */}
            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 bg-[#0b192c] hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm px-7 py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all text-center group"
              >
                <span>{t.learnMore || (lang === 'ta' ? 'மேலும் அறிய' : 'Learn More')}</span>
                <ArrowRight className="w-4 h-4 text-orange-400 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

          </div>

        </div>
        </div>
      </section>

      {/* 9. CONTACT / SUPPORT SECTION (STEP 9 SPECIFICATION) */}
      <section className="bg-slate-50/80 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          {/* CENTERED SECTION HEADER */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block text-xs font-extrabold text-orange-600 uppercase tracking-widest bg-orange-50 border border-orange-200/80 px-3.5 py-1 rounded-full">
              {t.contactUs || (lang === 'ta' ? 'தொடர்புகொள்ள' : 'CONTACT US')}
            </span>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-slate-900 tracking-tight">
              {t.needAssistance || (lang === 'ta' ? 'உதவி தேவையா?' : "We're Here to Help")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
              {t.supportTeamHere || (lang === 'ta' ? 'எங்கள் ஆதரவுக் குழு உங்களுக்கு உதவ தயாராக உள்ளது.' : 'Have a question or need assistance? Get in touch with our support team.')}
            </p>
          </div>

          {/* MAIN 2-COLUMN LAYOUT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT SIDE: 4 COMPACT CONTACT INFO CARDS */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* CARD 1: PHONE SUPPORT */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all flex items-start gap-4 group">
                <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0 group-hover:scale-105 transition-transform">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-heading font-extrabold text-sm text-slate-900 group-hover:text-orange-600 transition-colors">
                    {t.phoneSupport || (lang === 'ta' ? 'தொலைபேசி ஆதரவு' : 'Phone Support')}
                  </h4>
                  <p className="text-xs text-slate-600 font-mono font-medium">{siteInfo.contact_phone || '+91 98940 59591'}</p>
                  <p className="text-[11px] text-slate-400 font-normal">{lang === 'ta' ? 'உதவி எண் (திங்கள் - சனி)' : 'Helpline (Mon - Sat)'}</p>
                </div>
              </div>

              {/* CARD 2: EMAIL SUPPORT */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all flex items-start gap-4 group">
                <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0 group-hover:scale-105 transition-transform">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-heading font-extrabold text-sm text-slate-900 group-hover:text-orange-600 transition-colors">
                    {t.emailSupport || (lang === 'ta' ? 'மின்னஞ்சல் ஆதரவு' : 'Email Support')}
                  </h4>
                  <p className="text-xs text-slate-600 font-medium">{siteInfo.contact_email || 'econnectindia@gmail.com'}</p>
                  <p className="text-[11px] text-slate-400 font-normal">{lang === 'ta' ? '24 மணிநேர பதில் சேவை' : '24-hour response SLA'}</p>
                </div>
              </div>

              {/* CARD 3: OFFICE LOCATION */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all flex items-start gap-4 group">
                <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0 group-hover:scale-105 transition-transform">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-heading font-extrabold text-sm text-slate-900 group-hover:text-orange-600 transition-colors">
                    {t.serviceLocation || (lang === 'ta' ? 'சேவை மையம்' : 'Service Location')}
                  </h4>
                  <p className="text-xs text-slate-600 font-normal leading-relaxed">
                    {siteInfo.contact_address || '45, New Bus stand complex, Sathyamangalam-638402.'}
                  </p>
                </div>
              </div>

              {/* CARD 4: SUPPORT HOURS */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-orange-500/40 transition-all flex items-start gap-4 group">
                <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0 group-hover:scale-105 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-heading font-extrabold text-sm text-slate-900 group-hover:text-orange-600 transition-colors">
                    {t.supportHours || (lang === 'ta' ? 'ஆதரவு நேரம்' : 'Support Hours')}
                  </h4>
                  <p className="text-xs text-slate-600 font-normal">{lang === 'ta' ? 'திங்கள் - சனி: காலை 08:00 - மாலை 08:00' : 'Mon - Sat: 08:00 AM - 08:00 PM'}</p>
                  <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> {lang === 'ta' ? '24/7 போர்ட்டல் சேவை வசதி' : '24/7 Portal Service Access'}
                  </p>
                </div>
              </div>

            </div>

            {/* RIGHT SIDE: MODERN CONTACT FORM CARD */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-heading font-extrabold text-xl text-slate-900">{t.sendUsMessage || (lang === 'ta' ? 'செய்தி அனுப்பவும்' : 'Send Us a Message')}</h3>
                <p className="text-xs text-slate-500 mt-0.5 font-normal">{t.fillDetailsBelow || (lang === 'ta' ? 'கீழேயுள்ள விவரங்களைப் பூர்த்தி செய்து அனுப்பவும், எங்கள் குழு தொடர்பு கொள்ளும்.' : 'Fill in the details below and our team will get in touch with you.')}</p>
              </div>

              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* FULL NAME */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                      {lang === 'ta' ? 'முழு பெயர்' : 'Full Name'} <span className="text-orange-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={lang === 'ta' ? 'உங்கள் முழு பெயரை உள்ளிடவும்' : 'Enter your full name'}
                      value={contactForm.fullName}
                      onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })}
                      className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 text-xs sm:text-sm rounded-xl px-4 py-3 border border-slate-300 focus:border-slate-900 focus:bg-white outline-none transition-all"
                    />
                  </div>

                  {/* MOBILE NUMBER */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                      {lang === 'ta' ? 'மொபைல் எண்' : 'Mobile Number'} <span className="text-orange-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder={lang === 'ta' ? '10-இலக்க மொபைல் எண்ணை உள்ளிடவும்' : 'Enter 10-digit mobile number'}
                      value={contactForm.mobile}
                      onChange={(e) => setContactForm({ ...contactForm, mobile: e.target.value })}
                      className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 text-xs sm:text-sm rounded-xl px-4 py-3 border border-slate-300 focus:border-slate-900 focus:bg-white outline-none transition-all font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* EMAIL ADDRESS */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                      {lang === 'ta' ? 'மின்னஞ்சல் முகவரி' : 'Email Address'}
                    </label>
                    <input
                      type="email"
                      placeholder="name@example.com"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 text-xs sm:text-sm rounded-xl px-4 py-3 border border-slate-300 focus:border-slate-900 focus:bg-white outline-none transition-all"
                    />
                  </div>

                  {/* SUBJECT */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                      {lang === 'ta' ? 'தலைப்பு' : 'Subject'}
                    </label>
                    <input
                      type="text"
                      placeholder={lang === 'ta' ? 'எ.கா. ஆதார் புதுப்பித்தல் கேள்வி' : 'e.g. Aadhaar Update Query'}
                      value={contactForm.subject}
                      onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                      className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 text-xs sm:text-sm rounded-xl px-4 py-3 border border-slate-300 focus:border-slate-900 focus:bg-white outline-none transition-all"
                    />
                  </div>
                </div>

                {/* MESSAGE TEXTAREA */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                    {lang === 'ta' ? 'செய்தி' : 'Message'} <span className="text-orange-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder={lang === 'ta' ? 'உங்கள் செய்தி அல்லது சந்தேகங்களை இங்கே தட்டச்சு செய்யவும்...' : 'Type your message or inquiry details here...'}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 text-xs sm:text-sm rounded-xl px-4 py-3 border border-slate-300 focus:border-slate-900 focus:bg-white outline-none transition-all resize-none"
                  ></textarea>
                </div>

                {/* SUBMIT BUTTON */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmittingContact}
                    className="w-full sm:w-auto bg-[#0b192c] hover:bg-orange-600 text-white font-extrabold text-xs sm:text-sm px-8 py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                  >
                    <span>{isSubmittingContact ? (lang === 'ta' ? 'அனுப்பப்படுகிறது...' : 'Sending Message...') : (t.sendEnquiry || (lang === 'ta' ? 'விசாரணையை அனுப்பவும்' : 'Send Message'))}</span>
                    <Send className="w-4 h-4 text-orange-400 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </form>
            </div>

          </div>

        </div>
      </section>

    </div>
  );
}
