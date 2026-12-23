import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search, Clock, FileCheck, ArrowRight, Filter, AlertCircle, Fingerprint, CreditCard, Vote, FileText, MapPin, Globe, Car, Briefcase, Zap, Grid, X, CheckCircle2
} from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import { useLanguage } from '../context/LanguageContext';
import { getLocalizedService } from '../data/servicesCatalogData';
import { resolveMediaUrl } from '../utils/mediaUrl';
import { getCategoryStyle } from '../utils/categoryStyles';

const CATEGORY_TA_NAMES = {
  'aadhaar-services': 'ஆதார் சேவைகள்',
  'Aadhaar Services': 'ஆதார் சேவைகள்',
  'pan-services': 'PAN சேவைகள்',
  'PAN Services': 'PAN சேவைகள்',
  'voter-id-services': 'வாக்காளர் அடையாள அட்டை சேவைகள்',
  'Voter ID Services': 'வாக்காளர் அடையாள அட்டை சேவைகள்',
  'certificate-services': 'சான்றிதழ் சேவைகள்',
  'certificates': 'சான்றிதழ் சேவைகள்',
  'Certificate Services': 'சான்றிதழ் சேவைகள்',
  'land-patta-services': 'நிலம் & பட்டா சேவைகள்',
  'land-services': 'நிலம் & பட்டா சேவைகள்',
  'Land / Patta Services': 'நிலம் & பட்டா சேவைகள்',
  'passport-services': 'பாஸ்போர்ட் சேவைகள்',
  'Passport Services': 'பாஸ்போர்ட் சேவைகள்',
  'driving-licence-vehicle-services': 'ஓட்டுநர் உரிமம் & வாகனம்',
  'driving-services': 'ஓட்டுநர் உரிமம் & வாகனம்',
  'Driving Licence / Vehicle': 'ஓட்டுநர் உரிமம் & வாகனம்',
  'business-services': 'வணிகச் சேவைகள்',
  'Business Services': 'வணிகச் சேவைகள்',
  'utility-services': 'பயன்பாட்டுச் சேவைகள்',
  'Utility Services': 'பயன்பாட்டுச் சேவைகள்',
  'other-digital-services': 'பிற டிஜிட்டல் சேவைகள்',
  'Other Digital Services': 'பிற டிஜிட்டல் சேவைகள்',
  'ration-card-services': 'ரேஷன் கார்டு சேவைகள்',
  'Ration Card Services': 'ரேஷன் கார்டு சேவைகள்'
};

const toSearchText = (val) => {
  if (!val) return '';
  if (typeof val === 'string') return val.toLowerCase();
  if (Array.isArray(val)) {
    return val
      .map((item) => (typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item)))
      .join(' ')
      .toLowerCase();
  }
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val).toLowerCase();
    } catch {
      return '';
    }
  }
  return String(val).toLowerCase();
};

export default function ServicesDirectory() {
  const { lang, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'All';

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState('popular');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then((r) => r.ok ? r.json() : []).catch(() => []),
      fetch('/api/services').then((r) => r.ok ? r.json() : []).catch(() => [])
    ])
      .then(([catData, srvData]) => {
        if (Array.isArray(catData) && catData.length > 0) setCategories(catData);
        if (Array.isArray(srvData) && srvData.length > 0) setServices(srvData);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const localizedServices = services.map(srv => getLocalizedService(srv, lang));

  const filteredServices = localizedServices.filter((srv) => {
    const q = searchQuery.toLowerCase().trim();
    const catNameStr = toSearchText(srv.category_name);
    const catSlugStr = toSearchText(srv.category_slug);
    const selectedCatLower = selectedCategory.toLowerCase();

    const matchesCategory =
      selectedCategory === 'All' ||
      srv.category_slug === selectedCategory ||
      catSlugStr === selectedCatLower ||
      catNameStr === selectedCatLower;

    if (!q) return matchesCategory;

    const nameStr = toSearchText(srv.name);
    const descStr = toSearchText(srv.description);
    const eligStr = toSearchText(srv.eligibility);

    const matchesSearch =
      nameStr.includes(q) ||
      catNameStr.includes(q) ||
      catSlugStr.includes(q) ||
      descStr.includes(q) ||
      eligStr.includes(q);

    return matchesCategory && matchesSearch;
  });

  const sortedServices = [...filteredServices].sort((a, b) => {
    if (sortBy === 'price_low_high') return (a.fee || 0) - (b.fee || 0);
    if (sortBy === 'price_high_low') return (b.fee || 0) - (a.fee || 0);
    if (sortBy === 'newest') return (b.id || 0) - (a.id || 0);
    return 0;
  });

  const getCategoryIcon = (slug = '') => {
    const s = slug.toLowerCase();
    let img = '/cat_ration.png';
    let FallbackIcon = Grid;

    if (s.includes('aadhaar')) { img = '/cat_aadhaar.png'; FallbackIcon = Fingerprint; }
    else if (s.includes('pan')) { img = '/cat_pan.png'; FallbackIcon = CreditCard; }
    else if (s.includes('voter')) { img = '/cat_voter.png'; FallbackIcon = Vote; }
    else if (s.includes('certificate')) { img = '/cat_certificates.png'; FallbackIcon = FileText; }
    else if (s.includes('land')) { img = '/cat_land.png'; FallbackIcon = MapPin; }
    else if (s.includes('passport')) { img = '/cat_passport.png'; FallbackIcon = Globe; }
    else if (s.includes('driving') || s.includes('vehicle')) { img = '/cat_driving.png'; FallbackIcon = Car; }
    else if (s.includes('business')) { img = '/cat_business.png'; FallbackIcon = Briefcase; }
    else if (s.includes('utility')) { img = '/cat_utility.png'; FallbackIcon = Zap; }

    return (
      <div className="w-full h-full flex items-center justify-center relative">
        <img
          src={img}
          alt={slug}
          className="w-full h-full object-contain drop-shadow-sm"
          onError={(e) => {
            e.target.style.display = 'none';
            if (e.target.nextSibling) {
              e.target.nextSibling.style.display = 'flex';
            }
          }}
        />
        <div className="hidden w-full h-full items-center justify-center text-orange-500">
          <FallbackIcon className="w-8 h-8" />
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#F1F6FF] min-h-screen py-10 selection:bg-[#155EEF] selection:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* BREADCRUMBS */}
        <Breadcrumbs items={[{ label: t.allServices || (lang === 'ta' ? 'அனைத்து சேவைகள்' : 'All Services') }]} />

        {/* HEADER SECTION */}
        <div className="bg-gradient-to-br from-[#061638] via-[#071D49] to-[#0B2B6B] rounded-3xl p-8 sm:p-12 border border-[#155EEF]/30 shadow-xl text-center space-y-6 relative overflow-hidden">
          
          {/* Accent Background Orbs */}
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-[#08C7E8]/15 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-64 h-64 bg-[#155EEF]/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="max-w-2xl mx-auto space-y-3 relative z-10">
            <div>
              <span className="inline-block text-xs font-extrabold text-[#08C7E8] uppercase tracking-widest bg-white/10 border border-[#08C7E8]/30 px-3.5 py-1 rounded-full">
                {t.portalName}
              </span>
            </div>

            <h1 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight">
              {t.allServices || (lang === 'ta' ? 'அனைத்து சேவைகள்' : 'All Services')}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed">
              {t.findServiceSubtitle || (lang === 'ta' ? 'உங்களுக்குத் தேவையான சேவையைத் தேடுங்கள்' : 'Find the service you need')}
            </p>
          </div>

          {/* SEARCH BAR AREA */}
          <div className="max-w-2xl mx-auto pt-2 relative z-10">
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder={t.searchServicesPlaceholder || (lang === 'ta' ? 'சேவைகளைத் தேடுங்கள்...' : 'Search services...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 text-slate-900 placeholder-slate-400 text-sm rounded-2xl pl-12 pr-10 py-3.5 border border-slate-300 focus:border-[#155EEF] focus:bg-white outline-none transition-all shadow-xs font-medium"
              />
              <Search className="w-5 h-5 text-[#155EEF] absolute left-4 top-4 pointer-events-none" />
              
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-200/60 transition-colors"
                  aria-label="Clear Search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

        </div>

        {/* CATEGORY FILTER TABS & SORTING */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Filter className="w-4 h-4 text-[#155EEF]" /> {t.categoriesTitle || (lang === 'ta' ? 'சேவை வகைகள்' : 'Categories')}
              </span>
              <span className="text-xs sm:text-sm text-slate-600 font-black bg-slate-100 px-3 py-1 rounded-lg border border-slate-200/80">
                {filteredServices.length} {t.servicesCountSuffix || (lang === 'ta' ? 'சேவைகள்' : 'Services')}
              </span>
            </div>

            {/* SORTING CONTROLS */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs sm:text-sm font-bold text-slate-600">{t.sortByTitle || (lang === 'ta' ? 'வரிசைப்படுத்து' : 'Sort By')}:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold rounded-xl px-3 py-2 focus:border-[#155EEF] outline-none shadow-xs cursor-pointer"
              >
                <option value="popular">{t.sortPopular || (lang === 'ta' ? 'பிரபலமானவை' : 'Popular')}</option>
                <option value="newest">{t.sortNewest || (lang === 'ta' ? 'புதியவை' : 'Newest')}</option>
                <option value="price_low_high">{t.sortPriceLowHigh || (lang === 'ta' ? 'விலை: குறைவிலிருந்து அதிகம்' : 'Price: Low to High')}</option>
                <option value="price_high_low">{t.sortPriceHighLow || (lang === 'ta' ? 'விலை: அதிகத்திலிருந்து குறைவு' : 'Price: High to Low')}</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-3 pt-1 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('All')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold shrink-0 transition-all ${
                selectedCategory === 'All'
                  ? 'bg-gradient-to-r from-[#061638] to-[#155EEF] text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-[#F1F6FF] border border-blue-100 shadow-xs'
              }`}
            >
              {t.allCategoriesFilter || (lang === 'ta' ? 'அனைத்து வகைகள்' : 'All Categories')} ({services.length})
            </button>

            {categories.map((cat) => {
              const catName = lang === 'ta' ? (CATEGORY_TA_NAMES[cat.slug] || CATEGORY_TA_NAMES[cat.name] || cat.name) : cat.name;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold shrink-0 transition-all ${
                    selectedCategory === cat.slug
                      ? 'bg-gradient-to-r from-[#155EEF] to-[#087BFF] text-white shadow-md'
                      : 'bg-white text-slate-700 hover:bg-[#F1F6FF] border border-blue-100 shadow-xs'
                  }`}
                >
                  {catName}
                </button>
              );
            })}
          </div>
        </div>

        {/* SERVICE GRID */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-64 bg-slate-200/70 animate-pulse rounded-2xl"></div>
            ))}
          </div>
        ) : sortedServices.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {sortedServices.map((srv) => {
              const catStyle = getCategoryStyle(srv.category_slug || srv.category_name);
              return (
              <div
                key={srv.id}
                className={`bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-xl ${catStyle.accentBorder} transition-all duration-300 hover:-translate-y-1.5 flex flex-col h-full group overflow-hidden`}
              >
                {/* TOP BODY (Fills remaining space evenly so footer is always anchored at bottom) */}
                <div className="flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-3">
                    {/* CATEGORY ICON & FEE BADGE */}
                    <div className="flex items-center justify-between">
                      <div 
                        className={`w-12 h-12 rounded-xl ${catStyle.iconBg} border ${catStyle.iconBorder} p-1 flex items-center justify-center shadow-xs group-hover:scale-105 transition-all duration-300 overflow-hidden shrink-0`}
                        style={{ width: '48px', height: '48px', minWidth: '48px', minHeight: '48px', maxWidth: '48px', maxHeight: '48px' }}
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
                        <span className="flex items-center justify-center w-full h-full" style={{ display: srv.image_url ? 'none' : 'flex' }}>
                          {getCategoryIcon(srv.category_slug)}
                        </span>
                      </div>
                      <span className={`text-xs font-bold ${catStyle.badgeText} ${catStyle.badgeBg} border ${catStyle.badgeBorder} px-2.5 py-0.5 rounded-full shrink-0`}>
                        {srv.fee > 0 ? `₹${srv.fee}` : (lang === 'ta' ? 'இலவசம்' : 'FREE')}
                      </span>
                    </div>

                    {/* SERVICE NAME & DESCRIPTION WITH MATCHING HEIGHTS */}
                    <div>
                      <span className={`text-[11px] font-bold ${catStyle.badgeText} uppercase tracking-wider block mb-1 truncate`}>
                        {lang === 'ta' ? (CATEGORY_TA_NAMES[srv.category_name] || srv.category_name) : srv.category_name}
                      </span>
                      <h3 className={`font-heading font-extrabold text-base text-[#101D3A] ${catStyle.hoverText} transition-colors line-clamp-2 h-[2.75rem] leading-snug flex items-start`}>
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
                  </div>

                  {/* SLA & PROOF DETAILS */}
                  <div className="pt-1 flex flex-wrap gap-1.5 text-xs text-slate-600 font-medium min-h-[1.85rem] items-center">
                    <span className="flex items-center gap-1.5 bg-[#F1F6FF] px-2 py-0.5 rounded-lg border border-blue-100 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-[#155EEF] shrink-0" /> {lang === 'ta' ? 'செயலாக்கம்:' : 'SLA:'} {srv.processing_time || (lang === 'ta' ? '3-5 நாட்கள்' : '3-5 Days')}
                    </span>
                    <span className="flex items-center gap-1.5 bg-[#F1F6FF] px-2 py-0.5 rounded-lg border border-blue-100 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {lang === 'ta' ? 'மின்னணு முறை' : 'Online'}
                    </span>
                  </div>
                </div>

                {/* BOTTOM ACTION BUTTONS - PROPORTIONATE & COMPLETELY CONTAINED */}
                <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between gap-1.5 shrink-0">
                  <Link
                    to={`/enquiry/${srv.slug}`}
                    className={`text-xs font-bold text-[#64748B] ${catStyle.hoverText} transition-colors shrink-0 whitespace-nowrap inline-flex items-center gap-1 py-1`}
                  >
                    <span>{lang === 'ta' ? 'விவரங்கள்' : 'Details'}</span>
                    <span>→</span>
                  </Link>

                  <Link
                    to={`/apply/${srv.slug || srv.id}`}
                    className="bg-[#061638] hover:bg-[#155EEF] text-white font-extrabold text-xs px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-1 group/btn shrink-0 whitespace-nowrap active:scale-95"
                  >
                    <span>{lang === 'ta' ? 'சேவையைத் திறக்க' : 'Open Service'}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform shrink-0" />
                  </Link>
                </div>
              </div>
              );
            })}
          </div>
        ) : (
          /* EMPTY SEARCH RESULT STATE */
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/90 shadow-sm space-y-4 max-w-xl mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto text-[#155EEF]">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-heading font-extrabold text-lg text-slate-900">
                {t.noServicesFound || (lang === 'ta' ? 'சேவைகள் எதுவும் கிடைக்கவில்லை' : 'No services found')}
              </h3>
              <p className="text-xs text-slate-500">
                {t.tryChangingSearch || (lang === 'ta'
                  ? 'உங்கள் தேடல் அல்லது வடிகட்டிகளை மாற்றிப் பார்க்கவும்.'
                  : 'Try changing your search or filters.')}
              </p>
            </div>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-extrabold text-xs px-6 py-3 rounded-xl transition-all inline-flex items-center gap-2"
            >
              <span>{t.clearFiltersBtn || (lang === 'ta' ? 'வடிகட்டிகளை அழிக்கவும்' : 'Clear Filters')}</span>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
