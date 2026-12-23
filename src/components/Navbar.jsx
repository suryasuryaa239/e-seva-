import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Landmark, Search, Menu, X, ArrowRight, User, LogOut,
  ShieldCheck, FileSearch, Fingerprint, CreditCard, Vote, FileText, MapPin, Globe,
  Car, Briefcase, Zap, Grid, ChevronDown, Bell, HelpCircle, FileCheck, Layers, ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import NotificationBell from './NotificationBell';
import { resolveMediaUrl } from '../utils/mediaUrl';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, admin, logoutUser } = useAuth();
  const { lang, toggleLanguage, setLanguage, t } = useLanguage();
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [loginDropdownOpen, setLoginDropdownOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [siteLogoUrl, setSiteLogoUrl] = useState('');

  useEffect(() => {
    const loadLogo = () => {
      fetch('/api/settings')
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (data && data.site_logo_url !== undefined) {
            setSiteLogoUrl(data.site_logo_url || '');
          }
        })
        .catch(() => {});
    };
    loadLogo();
    window.addEventListener('site-settings-updated', loadLogo);
    return () => window.removeEventListener('site-settings-updated', loadLogo);
  }, []);

  const servicesMenuRef = useRef(null);
  const moreMenuRef = useRef(null);
  const userDropdownRef = useRef(null);
  const loginDropdownRef = useRef(null);

  // Close menus on route change
  useEffect(() => {
    setServicesMenuOpen(false);
    setMoreMenuOpen(false);
    setUserDropdownOpen(false);
    setLoginDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Handle click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (servicesMenuRef.current && !servicesMenuRef.current.contains(event.target)) {
        setServicesMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
        setMoreMenuOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
      if (loginDropdownRef.current && !loginDropdownRef.current.contains(event.target)) {
        setLoginDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (navSearch.trim()) {
      navigate(`/services?search=${encodeURIComponent(navSearch.trim())}`);
      setNavSearch('');
      setMobileMenuOpen(false);
    }
  };

  const isActive = (path) => location.pathname === path;

  // 11 Service Categories List
  const serviceCategories = [
    { name: lang === 'ta' ? 'ஆதார் சேவைகள்' : 'Aadhaar Services', slug: 'aadhaar', icon: Fingerprint, desc: lang === 'ta' ? 'பதிவு, பெயர், முகவரி, மொபைல் & புகைப்பட புதுப்பிப்புகள்' : 'Enrollment, Name, Address, Mobile & Photo Updates', badge: lang === 'ta' ? 'விரைவு' : 'Fast Track' },
    { name: lang === 'ta' ? 'PAN அட்டை சேவைகள்' : 'PAN Card Services', slug: 'pan', icon: CreditCard, desc: lang === 'ta' ? 'புதிய PAN, திருத்தங்கள், மறுபதிப்பு & ஆதார் இணைப்பு' : 'New PAN, Corrections, Reprint & Aadhaar Link', badge: lang === 'ta' ? 'பிரபலமானது' : 'Popular' },
    { name: lang === 'ta' ? 'வாக்காளர் அட்டை சேவைகள்' : 'Voter ID Services', slug: 'voter', icon: Vote, desc: lang === 'ta' ? 'புதிய வாக்காளர் பதிவு, முகவரி மாற்றம் & EPIC பதிவிறக்கம்' : 'New Voter Registration, Address Change & EPIC Download', badge: lang === 'ta' ? 'இலவசம்' : 'Free' },
    { name: lang === 'ta' ? 'சான்றிதழ் சேவைகள்' : 'Certificates', slug: 'certificates', icon: FileText, desc: lang === 'ta' ? 'வருமானம், சாதி, இருப்பிடம், பிறப்பு & இறப்பு சான்றிதழ்கள்' : 'Income, Community, Native, Birth & Death Certificates', badge: lang === 'ta' ? 'முக்கியமானது' : 'Essential' },
    { name: lang === 'ta' ? 'நிலம் & பட்டா சேவைகள்' : 'Land & Patta Services', slug: 'land', icon: MapPin, desc: lang === 'ta' ? 'பட்டா மாற்றம், சிட்டா விவரம், FMB வரைபடம் & EC' : 'Patta Transfer, Chitta Extraction, FMB Sketch & EC', badge: lang === 'ta' ? 'நில விவரங்கள்' : 'Land Records' },
    { name: lang === 'ta' ? 'பாஸ்போர்ட் சேவைகள்' : 'Passport Services', slug: 'passport', icon: Globe, desc: lang === 'ta' ? 'புதிய பாஸ்போர்ட், மறுபதிப்பு & தட்கால் விண்ணப்பங்கள்' : 'Fresh Passport, Re-issue & Tatkaal Applications', badge: lang === 'ta' ? 'தேசியம்' : 'National' },
    { name: lang === 'ta' ? 'ஓட்டுநர் உரிமம்' : 'Driving Licence', slug: 'driving-licence', icon: Car, desc: lang === 'ta' ? 'எல்.எல்.ஆர், ஓட்டுநர் உரிம புதுப்பித்தல் & முகவரி மாற்றம்' : 'Learner License, DL Renewal & Address Updates', badge: 'RTO' },
    { name: lang === 'ta' ? 'வாகன சேவைகள்' : 'Vehicle Services', slug: 'vehicle', icon: Car, desc: lang === 'ta' ? 'RC மாற்றம், NOC, தகுதிச் சான்றிதழ் & வரி செலுத்துதல்' : 'RC Transfer, NOC, Fitness Certificate & Tax Payment', badge: 'RTO' },
    { name: lang === 'ta' ? 'வணிக சேவைகள்' : 'Business Services', slug: 'business', icon: Briefcase, desc: lang === 'ta' ? 'MSME/உத்யம், GST பதிவு & FSSAI உரிமங்கள்' : 'MSME/Udyam, GST Registration & FSSAI Licenses', badge: lang === 'ta' ? 'வணிகம்' : 'Business' },
    { name: lang === 'ta' ? 'பயன்பாட்டு சேவைகள்' : 'Utility Services', slug: 'utility', icon: Zap, desc: lang === 'ta' ? 'மின்சார இணைப்பு, குடிநீர் & சொத்து வரி செலுத்துதல்' : 'Electricity Connection, Water & Property Tax Payments', badge: lang === 'ta' ? 'பயன்பாடு' : 'Utility' },
    { name: lang === 'ta' ? 'பிற டிஜிட்டல் சேவைகள்' : 'Other Digital Services', slug: 'other', icon: Grid, desc: lang === 'ta' ? 'ரேஷன் கார்டு, ஓய்வூதியம், இ-ஷ்ரம் & வேலைவாய்ப்பு பதிவு' : 'Ration Card, Pension, E-Shram & Employment Reg.', badge: lang === 'ta' ? 'டிஜிட்டல்' : 'Digital' }
  ];

  // More Navigation Links
  const moreLinks = [
    { name: lang === 'ta' ? 'எனது விண்ணப்பங்கள்' : 'My Applications', path: '/my-applications', icon: FileCheck, desc: lang === 'ta' ? 'சமர்ப்பிக்கப்பட்ட விண்ணப்பங்களைக் கண்காணிக்கவும்' : 'Track and manage your submitted applications' },
    { name: lang === 'ta' ? 'கட்டண வரலாறு' : 'Payment History', path: '/payments', icon: CreditCard, desc: lang === 'ta' ? 'கடந்த கால கட்டண ரசீதுகளைப் பார்க்கவும்' : 'View past fee payments and receipts' },
    { name: lang === 'ta' ? 'பணியமர்த்தல் & போர்ட்டல் வேலைகள்' : 'Careers & Portal Jobs', path: '/careers', icon: Briefcase, desc: lang === 'ta' ? 'இ-சேவை டிஜிட்டல் குழுவில் இணையுங்கள்' : 'Join the E-Seva digital operations team' },
    { name: lang === 'ta' ? 'தனியுரிமைக் கொள்கை' : 'Privacy Policy', path: '/privacy', icon: ShieldCheck, desc: lang === 'ta' ? 'தரவு தனியுரிமை மற்றும் பாதுகாப்பு தரநிலைகள்' : 'Data privacy and security standards' },
    { name: lang === 'ta' ? 'சேவை விதிகளும் நிபந்தனைகளும்' : 'Terms of Service', path: '/terms', icon: FileText, desc: lang === 'ta' ? 'போர்ட்டல் பயன்பாட்டு விதிமுறைகள்' : 'Portal terms of use and compliance' },
    { name: lang === 'ta' ? 'கட்டணத் திரும்பப்பெறும் கொள்கை' : 'Refund Policy', path: '/refund-policy', icon: HelpCircle, desc: lang === 'ta' ? 'கட்டணத் திரும்பப்பெறும் வழிகாட்டுதல்கள்' : 'Fee refund guidelines and processing' },
  ];

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-blue-100/80 sticky top-0 z-50 shadow-sm text-[#101D3A] selection:bg-[#155EEF] selection:text-white">
      <div className="max-w-[1440px] w-full mx-auto px-3 sm:px-4 lg:px-5 xl:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-1.5 lg:gap-2 xl:gap-4 min-w-0">
          
          {/* ========================================================================= */}
          {/* LEFT: E-SEVA LOGO, BRAND NAME & TAGLINE */}
          {/* ========================================================================= */}
          <Link to="/" className="flex items-center gap-2 sm:gap-3 group shrink-0 py-1">
            {/* EConnect Official Brand Logo */}
            <img 
              src={siteLogoUrl ? resolveMediaUrl(siteLogoUrl) : '/logo.png'} 
              alt="EConnect" 
              onError={(e) => { if (!e.currentTarget.src.endsWith('/logo.png')) e.currentTarget.src = '/logo.png'; }}
              className="w-10 h-10 sm:w-11 sm:h-11 object-contain rounded-xl drop-shadow-sm group-hover:scale-105 transition-transform shrink-0" 
            />
            
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-1.5 sm:gap-2 leading-none">
                <span className="font-heading font-extrabold text-lg sm:text-xl xl:text-2xl tracking-tight text-[#061638]">
                  ECONNECT
                </span>
                <span className="bg-[#F1F6FF] text-[#155EEF] border border-blue-200/80 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider px-1.5 sm:px-2 py-0.5 rounded-md">
                  PORTAL
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-[#64748B] font-medium tracking-wide mt-0.5 sm:mt-1 truncate max-w-[140px] sm:max-w-none hidden sm:block lg:hidden xl:block">
                {t.tagline}
              </p>
            </div>
          </Link>

          {/* ========================================================================= */}
          {/* CENTER: DESKTOP NAVIGATION LINKS */}
          {/* ========================================================================= */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 text-[11px] xl:text-xs font-semibold text-[#101D3A] shrink-0">
            
            {/* 1. HOME */}
            <Link
              to="/"
              className={`h-9 inline-flex items-center px-1.5 xl:px-2.5 2xl:px-3 rounded-lg transition-all ${
                isActive('/') 
                  ? 'text-[#155EEF] bg-[#F1F6FF] font-extrabold' 
                  : 'hover:text-[#155EEF] hover:bg-[#F1F6FF]/70'
              }`}
            >
              {t.home || (lang === 'ta' ? 'முகப்பு' : 'Home')}
            </Link>

            {/* 2. E-SERVICES ▼ DROPDOWN / MEGA-MENU */}
            <div className="relative" ref={servicesMenuRef}>
              <button
                onClick={() => {
                  setServicesMenuOpen(!servicesMenuOpen);
                  setMoreMenuOpen(false);
                }}
                className={`h-9 inline-flex items-center gap-1 px-1.5 xl:px-2.5 2xl:px-3 rounded-lg transition-all ${
                  isActive('/services') || location.pathname.startsWith('/services') || servicesMenuOpen
                    ? 'text-[#155EEF] bg-[#F1F6FF] font-extrabold'
                    : 'hover:text-[#155EEF] hover:bg-[#F1F6FF]/70'
                }`}
              >
                <span>{t.eServices || t.services || (lang === 'ta' ? 'சேவைகள்' : 'Services')}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${servicesMenuOpen ? 'rotate-180 text-[#08C7E8]' : 'text-slate-400'}`} />
              </button>

              {/* E-SERVICES MEGA-MENU */}
              {servicesMenuOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-[840px] bg-white border border-slate-200 rounded-2xl shadow-xl p-5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4 px-1">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-[#155EEF]">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-heading font-extrabold text-sm text-slate-900">{t.allCategories || (lang === 'ta' ? 'அனைத்து சேவைப் பிரிவுகள்' : 'All Service Categories')}</span>
                        <p className="text-[11px] text-slate-500 font-normal">Select a category to explore & apply for official digital services</p>
                      </div>
                    </div>
                    <Link
                      to="/services"
                      onClick={() => setServicesMenuOpen(false)}
                      className="text-xs font-bold text-[#061638] hover:text-[#155EEF] flex items-center gap-1 bg-slate-50 hover:bg-blue-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors"
                    >
                      {t.viewAllServices || (lang === 'ta' ? 'அனைத்து சேவைகள் →' : 'View All Directory →')}
                    </Link>
                  </div>

                  {/* 11 Dynamic Categories Grid */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {serviceCategories.map((cat, idx) => {
                      const Icon = cat.icon || Grid;
                      const catPath = `/services/${cat.slug}`;
                      
                      return (
                        <Link
                          key={idx}
                          to={catPath}
                          onClick={() => setServicesMenuOpen(false)}
                          className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50/70 hover:bg-slate-100/80 border border-slate-100 hover:border-slate-300 transition-all group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 group-hover:border-[#155EEF] flex items-center justify-center text-slate-800 group-hover:text-[#155EEF] shrink-0 transition-colors shadow-xs">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-slate-900 group-hover:text-[#155EEF] transition-colors truncate">
                                {cat.name}
                              </span>
                              {cat.badge && (
                                <span className="text-[9px] font-bold text-[#155EEF] bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded shrink-0">
                                  {cat.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5 font-normal">
                              {cat.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 3. MORE ▼ DROPDOWN */}
            <div className="relative" ref={moreMenuRef}>
              <button
                onClick={() => {
                  setMoreMenuOpen(!moreMenuOpen);
                  setServicesMenuOpen(false);
                }}
                className={`h-9 inline-flex items-center gap-1 px-1.5 xl:px-2.5 2xl:px-3 rounded-lg transition-all ${
                  moreMenuOpen ? 'text-slate-900 bg-slate-100 font-extrabold' : 'hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span>{t.more || (lang === 'ta' ? 'மேலும்' : 'More')}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${moreMenuOpen ? 'rotate-180 text-[#155EEF]' : 'text-slate-400'}`} />
              </button>

              {/* MORE DROPDOWN MENU */}
              {moreMenuOpen && (
                <div className="absolute top-full left-0 mt-3 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-3 py-1 mb-1">
                    Portal Resources & Info
                  </div>
                  <div className="space-y-1">
                    {moreLinks.map((item, idx) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={idx}
                          to={item.path}
                          onClick={() => setMoreMenuOpen(false)}
                          className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-100/80 transition-colors group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 group-hover:border-slate-400 flex items-center justify-center text-slate-700 group-hover:text-slate-900 shrink-0 mt-0.5">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="font-bold text-xs text-slate-900 group-hover:text-slate-950">
                              {item.name}
                            </div>
                            <p className="text-[10px] text-slate-500 font-normal leading-tight mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 4. ABOUT */}
            <Link
              to="/about"
              className={`h-9 inline-flex items-center px-1.5 xl:px-2.5 2xl:px-3 rounded-lg transition-all ${
                isActive('/about') 
                  ? 'text-slate-900 bg-slate-100 font-extrabold' 
                  : 'hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {t.about || t.aboutUs || (lang === 'ta' ? 'எங்களைப் பற்றி' : 'About Us')}
            </Link>

            {/* 5. CONTACT */}
            <Link
              to="/contact"
              className={`h-9 inline-flex items-center px-1.5 xl:px-2.5 2xl:px-3 rounded-lg transition-all ${
                isActive('/contact') 
                  ? 'text-slate-900 bg-slate-100 font-extrabold' 
                  : 'hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {t.contact || t.contactUs || (lang === 'ta' ? 'தொடர்புகொள்ள' : 'Contact Us')}
            </Link>
          </nav>

          {/* ========================================================================= */}
          {/* RIGHT: BUTTONS & AUTH ACTIONS */}
          {/* ========================================================================= */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-2 shrink-0 whitespace-nowrap">
            
            {/* LANGUAGE SWITCHER BUTTON (ENGLISH ↔ தமிழ்) */}
            <div className="h-8.5 xl:h-9 inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10.5px] xl:text-xs font-bold shadow-inner shrink-0">
              <button
                onClick={() => setLanguage('en')}
                className={`h-7.5 xl:h-8 px-1.5 xl:px-2.5 inline-flex items-center justify-center rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-slate-900 text-white font-extrabold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLanguage('ta')}
                className={`h-7.5 xl:h-8 px-1.5 xl:px-2.5 inline-flex items-center justify-center rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  lang === 'ta'
                    ? 'bg-gradient-to-r from-[#155EEF] to-[#087BFF] text-white font-extrabold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                தமிழ்
              </button>
            </div>

            {/* CHECK APPLICATION STATUS - Outlined Button */}
            <Link
              to="/track"
              className={`h-8.5 xl:h-9 inline-flex items-center gap-1 text-[11px] xl:text-xs font-bold px-2 xl:px-2.5 rounded-lg border border-slate-300 hover:border-slate-800 text-slate-800 hover:bg-slate-50 transition-all shrink-0 whitespace-nowrap ${
                isActive('/track') ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900' : ''
              }`}
            >
              <FileSearch className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="whitespace-nowrap">{lang === 'ta' ? 'விண்ணப்ப நிலை' : 'Track Status'}</span>
            </Link>

            {/* SIGN IN & REGISTER / USER PROFILE LOGIC */}
            {user ? (
              <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
                <NotificationBell />
                
                {/* User Profile Menu */}
                <div className="relative" ref={userDropdownRef}>
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="h-9 inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-[11px] xl:text-xs px-2.5 xl:px-3.5 rounded-lg border border-slate-300 transition-colors shrink-0 whitespace-nowrap"
                  >
                    <User className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                    <span>{user.name ? user.name.split(' ')[0] : 'User'}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50 text-xs">
                      <div className="px-4 py-2.5 border-b border-slate-100">
                        <p className="font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
                      </div>

                      <Link
                        to="/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium"
                      >
                        <User className="w-3.5 h-3.5 text-slate-600" /> {t.dashboardNav || 'My Dashboard'}
                      </Link>

                      <Link
                        to="/my-applications"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium"
                      >
                        <FileCheck className="w-3.5 h-3.5 text-emerald-600" /> {t.myApplicationsNav || 'My Applications'}
                      </Link>

                      <Link
                        to="/payments"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#155EEF]" /> {t.paymentLedgerTitle || 'Payment History'}
                      </Link>

                      <Link
                        to="/notifications"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium"
                      >
                        <Bell className="w-3.5 h-3.5 text-blue-600" /> {t.dashNotifications || 'Notifications'}
                      </Link>

                      <Link
                        to="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-slate-600" /> {t.profileNav || 'Profile Settings'}
                      </Link>

                      <div className="pt-1 border-t border-slate-100 mt-1">
                        <button
                          onClick={() => {
                            logoutUser();
                            setUserDropdownOpen(false);
                            navigate('/');
                          }}
                          className="flex items-center gap-2 w-full px-4 py-2 text-rose-600 hover:bg-rose-50 transition-colors font-bold"
                        >
                          <LogOut className="w-3.5 h-3.5" /> {t.logoutNav || 'Logout'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1 xl:gap-2 shrink-0 whitespace-nowrap">
                {/* DIRECT LOGIN LINK */}
                <Link
                  to="/login"
                  className="h-8.5 xl:h-9 inline-flex items-center gap-1 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-extrabold text-[11px] xl:text-xs px-2.5 xl:px-3.5 rounded-lg shadow-sm transition-all border border-[#155EEF]/40 uppercase shrink-0 whitespace-nowrap cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#08C7E8] shrink-0" />
                  <span>{lang === 'ta' ? 'உள்நுழைக' : 'LOGIN'}</span>
                </Link>
              </div>
            )}

          </div>

          {/* ========================================================================= */}
          {/* MOBILE HAMBURGER BUTTON & LANGUAGE TOGGLE */}
          {/* ========================================================================= */}
          <div className="flex items-center lg:hidden gap-2">
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1 bg-blue-50 hover:bg-blue-100 text-[#155EEF] border border-blue-200 px-2.5 py-1.5 rounded-lg font-bold text-xs transition-all shadow-xs cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#155EEF]" />
              <span>{lang === 'en' ? 'தமிழ்' : 'EN'}</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-slate-100 text-slate-800 hover:text-slate-950 border border-slate-300 focus:outline-none"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6 text-slate-900" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE RESPONSIVE NAVIGATION DRAWER */}
      {/* ========================================================================= */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200/80 px-4 pt-3 pb-6 space-y-4 shadow-2xl max-h-[calc(100vh-70px)] overflow-y-auto animate-in slide-in-from-top-2 duration-200">
          <div className="space-y-4 max-w-md mx-auto">
            
            {/* Quick Search */}
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                placeholder={t.searchPlaceholder || (lang === 'ta' ? 'சேவைகளைத் தேடவும் (ஆதார், பான், பட்டா)...' : 'Search services (Aadhaar, PAN, Patta)...')}
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                className="w-full bg-slate-50 text-slate-900 text-xs font-medium rounded-xl pl-9 pr-4 py-2.5 border border-slate-200 focus:border-[#155EEF] focus:bg-white outline-none shadow-xs transition-all"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </form>

            {/* Mobile App Grid Navigation Cards */}
            <div className="space-y-3">
              <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider px-1">
                Quick Navigation
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all ${
                    isActive('/') 
                      ? 'bg-[#061638] text-white border-[#061638] font-extrabold shadow-xs' 
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200/90 text-slate-800 font-bold'
                  }`}
                >
                  <Grid className={`w-4 h-4 shrink-0 ${isActive('/') ? 'text-[#08C7E8]' : 'text-[#155EEF]'}`} />
                  <span className="text-xs truncate">{t.home ? t.home.toUpperCase() : (lang === 'ta' ? 'முகப்பு' : 'HOME')}</span>
                </Link>

                <Link
                  to="/track"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200/90 text-[#061638] font-bold transition-all shadow-xs"
                >
                  <FileSearch className="w-4 h-4 text-[#155EEF] shrink-0" />
                  <span className="text-xs truncate">{lang === 'ta' ? 'விண்ணப்ப நிலை' : 'TRACK STATUS'}</span>
                </Link>

                <Link
                  to="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all ${
                    isActive('/about') 
                      ? 'bg-[#061638] text-white border-[#061638] font-extrabold shadow-xs' 
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200/90 text-slate-800 font-bold'
                  }`}
                >
                  <HelpCircle className={`w-4 h-4 shrink-0 ${isActive('/about') ? 'text-[#08C7E8]' : 'text-emerald-600'}`} />
                  <span className="text-xs truncate">{lang === 'ta' ? 'எங்களைப் பற்றி' : 'ABOUT US'}</span>
                </Link>

                <Link
                  to="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all ${
                    isActive('/contact') 
                      ? 'bg-[#061638] text-white border-[#061638] font-extrabold shadow-xs' 
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200/90 text-slate-800 font-bold'
                  }`}
                >
                  <Globe className={`w-4 h-4 shrink-0 ${isActive('/contact') ? 'text-[#08C7E8]' : 'text-[#155EEF]'}`} />
                  <span className="text-xs truncate">{lang === 'ta' ? 'தொடர்புகொள்ள' : 'CONTACT US'}</span>
                </Link>
              </div>
            </div>

            {/* Accordion Categories & Resources Section */}
            <div className="space-y-2 pt-1">
              <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider px-1">
                Portal Directory
              </div>

              {/* Accordion 1: E-SERVICES CATEGORIES */}
              <div className="border border-slate-200/90 rounded-xl overflow-hidden bg-slate-50/70 shadow-xs">
                <button
                  onClick={() => setMobileServicesOpen(!mobileServicesOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 text-left font-bold text-slate-900 text-xs cursor-pointer"
                >
                  <div className="flex items-center space-x-2">
                    <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{lang === 'ta' ? 'சேவை பிரிவுகள்' : 'E-SERVICES'} ({serviceCategories.length})</span>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${mobileServicesOpen ? 'rotate-180 text-[#155EEF]' : ''}`} />
                </button>

                {mobileServicesOpen && (
                  <div className="px-2 pb-2 space-y-1 border-t border-slate-200/80 pt-1.5 bg-white font-medium text-xs max-h-56 overflow-y-auto">
                    {serviceCategories.map((cat, i) => {
                      const CatIcon = cat.icon || Grid;
                      return (
                        <Link
                          key={i}
                          to={`/services/${cat.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center justify-between p-1.5 rounded-lg text-slate-700 hover:text-[#155EEF] hover:bg-blue-50/70 transition-colors group"
                        >
                          <div className="flex items-center space-x-2 min-w-0">
                            <div className="w-5 h-5 rounded bg-slate-100 group-hover:bg-blue-100 text-slate-600 group-hover:text-[#155EEF] flex items-center justify-center shrink-0">
                              <CatIcon className="w-3 h-3" />
                            </div>
                            <span className="truncate font-semibold text-[11px] text-slate-800 group-hover:text-[#155EEF]">{cat.name}</span>
                          </div>
                          {cat.badge && (
                            <span className="text-[9px] font-bold text-[#155EEF] bg-blue-50 border border-blue-200 px-1 py-0.1 rounded shrink-0">
                              {cat.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                    <Link
                      to="/services"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-2.5 py-1.5 rounded-lg font-bold text-[11px] text-[#155EEF] bg-blue-50 hover:bg-blue-100 text-center mt-1 border border-blue-200 transition-colors"
                    >
                      {t.viewAllServices || (lang === 'ta' ? 'அனைத்து சேவைகள் →' : 'View Full Directory →')}
                    </Link>
                  </div>
                )}
              </div>

              {/* Accordion 2: MORE RESOURCES */}
              <div className="border border-slate-200/90 rounded-xl overflow-hidden bg-slate-50/70 shadow-xs">
                <button
                  onClick={() => setMobileMoreOpen(!mobileMoreOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 text-left font-bold text-slate-900 text-xs cursor-pointer"
                >
                  <div className="flex items-center space-x-2">
                    <Zap className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>{lang === 'ta' ? 'கூடுதல் வளங்கள்' : 'RESOURCES'} ({moreLinks.length})</span>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${mobileMoreOpen ? 'rotate-180 text-[#155EEF]' : ''}`} />
                </button>

                {mobileMoreOpen && (
                  <div className="px-2 pb-2 space-y-1 border-t border-slate-200/80 pt-1.5 bg-white font-medium text-xs">
                    {moreLinks.map((item, i) => {
                      const ItemIcon = item.icon || FileText;
                      return (
                        <Link
                          key={i}
                          to={item.path}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center space-x-2 p-1.5 rounded-lg text-slate-700 hover:text-slate-950 hover:bg-slate-100 transition-colors group"
                        >
                          <div className="w-5 h-5 rounded bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                            <ItemIcon className="w-3 h-3 text-slate-600" />
                          </div>
                          <span className="font-semibold text-[11px] text-slate-800">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Bottom Action Buttons */}
            <div className="pt-2.5 border-t border-slate-200">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="bg-gradient-to-r from-[#061638] to-[#155EEF] text-white font-extrabold text-xs px-3.5 py-2.5 rounded-xl w-full text-center flex items-center justify-center space-x-2 shadow-xs"
                  >
                    <User className="w-3.5 h-3.5 text-[#08C7E8]" />
                    <span>{t.dashboardNav || (lang === 'ta' ? 'முகப்புப்பலகை' : 'My Dashboard')} ({user.name ? user.name.split(' ')[0] : 'User'})</span>
                  </Link>
                  <button
                    onClick={() => {
                      logoutUser();
                      setMobileMenuOpen(false);
                    }}
                    className="bg-rose-100 text-rose-700 p-2.5 rounded-xl hover:bg-rose-200 cursor-pointer shadow-xs"
                    title="Logout"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="bg-slate-100 text-slate-900 font-extrabold text-xs py-2.5 rounded-xl text-center border border-slate-300 hover:bg-slate-200 shadow-xs transition-all"
                  >
                    {t.login ? t.login.toUpperCase() : (lang === 'ta' ? 'உள்நுழைக' : 'LOGIN')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="bg-gradient-to-r from-[#061638] to-[#155EEF] text-white font-extrabold text-xs py-2.5 rounded-xl text-center shadow-xs hover:from-[#155EEF] hover:to-[#087BFF] flex items-center justify-center gap-1.5 uppercase transition-all"
                  >
                    <span>{t.registerNav || (lang === 'ta' ? 'பதிவு செய்ய' : 'REGISTER')}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#08C7E8]" />
                  </Link>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </header>
  );
}

