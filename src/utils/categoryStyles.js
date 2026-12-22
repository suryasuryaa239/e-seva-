// Single source of truth for Service Category visual theme tokens.
// Maps existing category slugs or names to consistent Tailwind classes.

const CATEGORY_STYLE_MAP = {
  aadhaar: {
    key: 'aadhaar',
    iconBg: 'bg-orange-50',
    iconText: 'text-orange-600',
    iconBorder: 'border-orange-200/80',
    gradientBg: 'from-orange-50/80 via-rose-50/30 to-white',
    badgeBg: 'bg-orange-50',
    badgeText: 'text-orange-700',
    badgeBorder: 'border-orange-200',
    accentBorder: 'hover:border-orange-400/60',
    hoverText: 'group-hover:text-orange-600',
    accentBar: 'bg-orange-500',
    solidGradient: 'from-orange-500 to-amber-500'
  },
  pan: {
    key: 'pan',
    iconBg: 'bg-violet-50',
    iconText: 'text-violet-600',
    iconBorder: 'border-violet-200/80',
    gradientBg: 'from-violet-50/80 via-purple-50/30 to-white',
    badgeBg: 'bg-violet-50',
    badgeText: 'text-violet-700',
    badgeBorder: 'border-violet-200',
    accentBorder: 'hover:border-violet-400/60',
    hoverText: 'group-hover:text-violet-600',
    accentBar: 'bg-violet-600',
    solidGradient: 'from-violet-600 to-purple-600'
  },
  vehicle: {
    key: 'vehicle',
    iconBg: 'bg-blue-50',
    iconText: 'text-blue-700',
    iconBorder: 'border-blue-200/80',
    gradientBg: 'from-blue-50/80 via-sky-50/30 to-white',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-700',
    badgeBorder: 'border-blue-200',
    accentBorder: 'hover:border-blue-500/60',
    hoverText: 'group-hover:text-blue-700',
    accentBar: 'bg-blue-700',
    solidGradient: 'from-blue-600 to-indigo-700'
  },
  voter: {
    key: 'voter',
    iconBg: 'bg-emerald-50',
    iconText: 'text-emerald-600',
    iconBorder: 'border-emerald-200/80',
    gradientBg: 'from-emerald-50/80 via-teal-50/30 to-white',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    badgeBorder: 'border-emerald-200',
    accentBorder: 'hover:border-emerald-400/60',
    hoverText: 'group-hover:text-emerald-600',
    accentBar: 'bg-emerald-600',
    solidGradient: 'from-emerald-500 to-teal-600'
  },
  ration: {
    key: 'ration',
    iconBg: 'bg-amber-50',
    iconText: 'text-amber-600',
    iconBorder: 'border-amber-200/80',
    gradientBg: 'from-amber-50/80 via-yellow-50/30 to-white',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    badgeBorder: 'border-amber-200',
    accentBorder: 'hover:border-amber-400/60',
    hoverText: 'group-hover:text-amber-700',
    accentBar: 'bg-amber-500',
    solidGradient: 'from-amber-500 to-orange-500'
  },
  farmer: {
    key: 'farmer',
    iconBg: 'bg-green-50',
    iconText: 'text-green-600',
    iconBorder: 'border-green-200/80',
    gradientBg: 'from-green-50/80 via-emerald-50/30 to-white',
    badgeBg: 'bg-green-50',
    badgeText: 'text-green-700',
    badgeBorder: 'border-green-200',
    accentBorder: 'hover:border-green-400/60',
    hoverText: 'group-hover:text-green-700',
    accentBar: 'bg-green-600',
    solidGradient: 'from-green-500 to-emerald-600'
  },
  certificates: {
    key: 'certificates',
    iconBg: 'bg-teal-50',
    iconText: 'text-teal-600',
    iconBorder: 'border-teal-200/80',
    gradientBg: 'from-teal-50/80 via-cyan-50/30 to-white',
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-700',
    badgeBorder: 'border-teal-200',
    accentBorder: 'hover:border-teal-400/60',
    hoverText: 'group-hover:text-teal-700',
    accentBar: 'bg-teal-600',
    solidGradient: 'from-teal-500 to-cyan-600'
  },
  land: {
    key: 'land',
    iconBg: 'bg-indigo-50',
    iconText: 'text-indigo-600',
    iconBorder: 'border-indigo-200/80',
    gradientBg: 'from-indigo-50/80 via-blue-50/30 to-white',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-700',
    badgeBorder: 'border-indigo-200',
    accentBorder: 'hover:border-indigo-400/60',
    hoverText: 'group-hover:text-indigo-600',
    accentBar: 'bg-indigo-600',
    solidGradient: 'from-indigo-600 to-blue-700'
  },
  passport: {
    key: 'passport',
    iconBg: 'bg-rose-50',
    iconText: 'text-rose-700',
    iconBorder: 'border-rose-200/80',
    gradientBg: 'from-rose-50/80 via-pink-50/30 to-white',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    badgeBorder: 'border-rose-200',
    accentBorder: 'hover:border-rose-400/60',
    hoverText: 'group-hover:text-rose-700',
    accentBar: 'bg-rose-600',
    solidGradient: 'from-rose-600 to-pink-600'
  },
  astrology: {
    key: 'astrology',
    iconBg: 'bg-purple-50',
    iconText: 'text-purple-700',
    iconBorder: 'border-purple-200/80',
    gradientBg: 'from-purple-50/80 via-violet-50/30 to-white',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700',
    badgeBorder: 'border-purple-200',
    accentBorder: 'hover:border-purple-400/60',
    hoverText: 'group-hover:text-purple-700',
    accentBar: 'bg-purple-700',
    solidGradient: 'from-purple-700 to-indigo-700'
  },
  business: {
    key: 'business',
    iconBg: 'bg-slate-100',
    iconText: 'text-slate-700',
    iconBorder: 'border-slate-300/80',
    gradientBg: 'from-slate-100/80 via-slate-50/30 to-white',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    badgeBorder: 'border-slate-300',
    accentBorder: 'hover:border-slate-400/70',
    hoverText: 'group-hover:text-slate-800',
    accentBar: 'bg-slate-700',
    solidGradient: 'from-slate-600 to-slate-800'
  },
  utility: {
    key: 'utility',
    iconBg: 'bg-sky-50',
    iconText: 'text-sky-600',
    iconBorder: 'border-sky-200/80',
    gradientBg: 'from-sky-50/80 via-cyan-50/30 to-white',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-700',
    badgeBorder: 'border-sky-200',
    accentBorder: 'hover:border-sky-400/60',
    hoverText: 'group-hover:text-sky-700',
    accentBar: 'bg-sky-500',
    solidGradient: 'from-sky-500 to-blue-600'
  },
  default: {
    key: 'default',
    iconBg: 'bg-slate-100',
    iconText: 'text-[#155EEF]',
    iconBorder: 'border-slate-200',
    gradientBg: 'from-[#F1F6FF] via-slate-50 to-white',
    badgeBg: 'bg-[#F1F6FF]',
    badgeText: 'text-[#071D49]',
    badgeBorder: 'border-blue-200/80',
    accentBorder: 'hover:border-[#155EEF]/50',
    hoverText: 'group-hover:text-[#155EEF]',
    accentBar: 'bg-[#155EEF]',
    solidGradient: 'from-[#071D49] to-[#155EEF]'
  }
};

export function getCategoryStyle(slugOrName = '') {
  const s = String(slugOrName || '').toLowerCase();
  if (!s) return CATEGORY_STYLE_MAP.default;

  if (s.includes('aadhaar') || s.includes('aadhar')) return CATEGORY_STYLE_MAP.aadhaar;
  if (s.includes('pan')) return CATEGORY_STYLE_MAP.pan;
  if (s.includes('vehicle') || s.includes('driving') || s.includes('rto') || s.includes('rc') || s.includes('dl')) {
    return CATEGORY_STYLE_MAP.vehicle;
  }
  if (s.includes('voter') || s.includes('epic')) return CATEGORY_STYLE_MAP.voter;
  if (s.includes('ration') || s.includes('smart card') || s.includes('welfare') || s.includes('other-digital-services')) return CATEGORY_STYLE_MAP.ration;
  if (s.includes('farmer') || s.includes('agri') || s.includes('kisan')) return CATEGORY_STYLE_MAP.farmer;
  if (s.includes('certificate') || s.includes('revenue')) return CATEGORY_STYLE_MAP.certificates;
  if (s.includes('land') || s.includes('patta') || s.includes('chitta') || s.includes('ec')) return CATEGORY_STYLE_MAP.land;
  if (s.includes('passport') || s.includes('travel')) return CATEGORY_STYLE_MAP.passport;
  if (s.includes('astro') || s.includes('jathagam') || s.includes('horoscope')) return CATEGORY_STYLE_MAP.astrology;
  if (s.includes('business') || s.includes('gst') || s.includes('msme')) return CATEGORY_STYLE_MAP.business;
  if (s.includes('utility') || s.includes('bill') || s.includes('eb') || s.includes('water')) return CATEGORY_STYLE_MAP.utility;

  return CATEGORY_STYLE_MAP.default;
}

export default CATEGORY_STYLE_MAP;
