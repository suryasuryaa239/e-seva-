import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  User, Lock, Mail, Phone, ShieldCheck, ArrowRight, Eye, EyeOff,
  RefreshCw, Shield, Zap, Clock, Info
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { sanitizePhone, formatAadhaar } from '../utils/formFormatters';

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginUser } = useAuth();
  const { addToast } = useToast();
  const { t, lang } = useLanguage();

  const [isRegister, setIsRegister] = useState(location.pathname === '/register');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    aadhaar_no: '',
    password: ''
  });

  useEffect(() => {
    setIsRegister(location.pathname === '/register');
  }, [location.pathname]);

  const handleAutoFillDemo = () => {
    setFormData(prev => ({
      ...prev,
      email: 'user@eseva.gov.in',
      password: 'Password123'
    }));
    addToast(
      lang === 'ta'
        ? 'டெமோ பயனர் விவரங்கள் நிரப்பப்பட்டன!'
        : 'Demo citizen credentials auto-filled!',
      'info'
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';

    const payload = isRegister
      ? {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          aadhaar_no: formData.aadhaar_no.trim(),
          password: formData.password
        }
      : {
          email: formData.email.trim(),
          identifier: formData.email.trim(),
          password: formData.password
        };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        if (isRegister) {
          try {
            const existingLocals = JSON.parse(localStorage.getItem('eseva_registered_users') || '[]');
            const filtered = existingLocals.filter(u => u.email !== payload.email);
            filtered.push({
              id: data.user?.id || Date.now(),
              name: payload.name,
              email: payload.email,
              phone: payload.phone,
              aadhaar_no: payload.aadhaar_no,
              password: payload.password,
              token: data.token
            });
            localStorage.setItem('eseva_registered_users', JSON.stringify(filtered));
          } catch (e) {
            console.warn('LocalStorage backup error:', e);
          }
        }

        addToast(
          isRegister
            ? (lang === 'ta' ? 'பதிவு முடிந்தது! இ-சேவைக்கு வரவேற்கிறோம்.' : 'Registration successful! Welcome to E-Seva.')
            : (lang === 'ta' ? 'வெற்றிகரமாக உள்நுழைந்தீர்கள்!' : 'Logged in successfully!'),
          'success'
        );
        loginUser(data.user, data.token);
        const searchParams = new URLSearchParams(window.location.search);
        const redirect = isRegister ? '/dashboard' : (searchParams.get('redirect') || '/dashboard');
        navigate(redirect);
      } else {
        // Fallback for local registered users if server restart
        if (!isRegister) {
          try {
            const existingLocals = JSON.parse(localStorage.getItem('eseva_registered_users') || '[]');
            const loginId = payload.email.trim().toLowerCase();
            const loginDigits = loginId.replace(/\D/g, '');

            const matchedLocal = existingLocals.find(u =>
              (u.email && u.email.toLowerCase() === loginId) ||
              (u.phone && (u.phone.trim() === loginId || (loginDigits.length >= 10 && u.phone.replace(/\D/g, '') === loginDigits))) ||
              (u.aadhaar_no && (u.aadhaar_no.trim() === loginId || (loginDigits.length >= 10 && u.aadhaar_no.replace(/\D/g, '') === loginDigits)))
            );

            if (matchedLocal && matchedLocal.password === payload.password) {
              fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: matchedLocal.name,
                  email: matchedLocal.email,
                  phone: matchedLocal.phone,
                  aadhaar_no: matchedLocal.aadhaar_no,
                  password: matchedLocal.password
                })
              }).then(r => r.json()).then(syncData => {
                const userToUse = syncData.user || { id: matchedLocal.id, name: matchedLocal.name, email: matchedLocal.email, phone: matchedLocal.phone, aadhaar_no: matchedLocal.aadhaar_no };
                const tokenToUse = syncData.token || matchedLocal.token || ('token_' + Date.now());
                loginUser(userToUse, tokenToUse);
              }).catch(() => {
                loginUser({ id: matchedLocal.id, name: matchedLocal.name, email: matchedLocal.email, phone: matchedLocal.phone, aadhaar_no: matchedLocal.aadhaar_no }, matchedLocal.token || ('token_' + Date.now()));
              });

              addToast(lang === 'ta' ? 'வெற்றிகரமாக உள்நுழைந்தீர்கள்!' : 'Logged in successfully!', 'success');
              navigate('/dashboard');
              return;
            }
          } catch (localErr) {
            console.warn('Fallback login error:', localErr);
          }
        }

        addToast(data.error || (lang === 'ta' ? 'அனுமதி தோல்வி' : 'Authentication failed'), 'error');
      }
    } catch (err) {
      console.error(err);
      addToast(lang === 'ta' ? 'சேவையக இணைப்பு பிழை.' : 'Server connection error. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F1F6FF] py-6 sm:py-10 px-3 sm:px-6 font-sans selection:bg-[#155EEF] selection:text-white flex items-center justify-center">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 bg-white rounded-3xl border border-slate-200/90 shadow-2xl overflow-hidden">

        {/* LEFT PANEL: BRANDING & SERVICE CHIPS (DESKTOP) */}
        <div className="bg-gradient-to-br from-[#061638] via-[#071D49] to-[#155EEF] p-8 lg:p-10 text-white relative overflow-hidden hidden lg:flex flex-col justify-between items-center text-center">
          {/* Faint large ring in top corner */}
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full border-[28px] border-[#08C7E8]/10 pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-[#08C7E8]/10 blur-3xl pointer-events-none" />

          <div className="space-y-5 relative z-10 w-full flex flex-col items-center">
            {/* Logo in white rounded box with cyan border */}
            <Link to="/" className="group flex flex-col items-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-white border-2 border-[#08C7E8] p-2 flex items-center justify-center shadow-lg shadow-[#08C7E8]/20 group-hover:scale-105 transition-transform">
                <img
                  src="/logo.png"
                  alt="E-Seva Logo"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="space-y-1.5">
                <span className="font-heading font-black text-2xl tracking-tight text-white block leading-none">
                  {t.portalName || 'E-Connect Seva'}
                </span>
                <span className="inline-flex items-center space-x-1.5 bg-[#08C7E8]/15 border border-[#08C7E8]/40 px-3 py-0.5 rounded-full text-[10px] font-black text-[#08C7E8] uppercase tracking-widest">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{lang === 'ta' ? 'பிரீமியம் போர்ட்டல்' : 'Premium Portal'}</span>
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-sm">
              {isRegister
                ? (lang === 'ta' ? 'டிஜிட்டல் அரசு சேவைகளுக்கு உங்கள் கணக்கைத் தொடங்குங்கள்.' : 'Create your citizen account to access verified Tamil Nadu digital services.')
                : (lang === 'ta' ? 'அரசு சான்றிதழ்கள், விண்ணப்ப நிலை மற்றும் கட்டணங்களை எளிதாக நிர்வகிக்கவும்.' : 'Access digital government services, track live applications, and download verified certificates.')}
            </p>

            {/* Existing Service Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {[
                { label: lang === 'ta' ? 'ஆதார்' : 'Aadhaar', to: '/services/aadhaar' },
                { label: 'PAN', to: '/services/pan-services' },
                { label: 'RC & DL', to: '/services/driving-licence' },
                { label: lang === 'ta' ? 'ரேஷன்' : 'Ration', to: '/services/other-digital-services' },
                { label: lang === 'ta' ? 'வாக்காளர்' : 'Voter', to: '/services/voter' }
              ].map((chip) => (
                <Link
                  key={chip.label}
                  to={chip.to}
                  className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-slate-100 transition-colors"
                >
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Three Small Glass Cards */}
          <div className="grid grid-cols-3 gap-2.5 w-full relative z-10 pt-6">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 text-center space-y-1">
              <Shield className="w-4 h-4 text-[#08C7E8] mx-auto" />
              <span className="text-[11px] font-extrabold text-white block">{lang === 'ta' ? 'பாதுகாப்பு' : 'Secure Login'}</span>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 text-center space-y-1">
              <Zap className="w-4 h-4 text-[#08C7E8] mx-auto" />
              <span className="text-[11px] font-extrabold text-white block">{lang === 'ta' ? 'விரைவு சேவை' : 'Fast Access'}</span>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 text-center space-y-1">
              <Clock className="w-4 h-4 text-[#08C7E8] mx-auto" />
              <span className="text-[11px] font-extrabold text-white block">{lang === 'ta' ? '24/7 சேவை' : 'Premium Portal'}</span>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: CLEAN FORM */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-5">

          {/* Header */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black text-[#155EEF] uppercase tracking-widest bg-[#F1F6FF] border border-[#155EEF]/20 px-3 py-1 rounded-full inline-block">
              {isRegister ? (lang === 'ta' ? 'புதிய கணக்கு' : 'CITIZEN REGISTRATION') : (lang === 'ta' ? 'குடிமகன் உள்நுழைவு' : 'CITIZEN ACCESS')}
            </span>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-[#061638] tracking-tight">
              {isRegister ? (
                lang === 'ta' ? 'புதிய கணக்கைத் தொடங்குங்கள்' : <>Create <span className="text-[#155EEF]">Account</span></>
              ) : (
                lang === 'ta' ? 'மீண்டும் வருக!' : <>Welcome <span className="text-[#155EEF]">Back!</span></>
              )}
            </h2>
            <p className="text-xs text-[#64748B]">
              {isRegister
                ? (lang === 'ta' ? 'உங்கள் விவரங்களை நிரப்பி பதிவு செய்யவும்.' : 'Fill in your details below to register for portal services.')
                : (lang === 'ta' ? 'உங்கள் கணக்கில் உள்நுழைய விவரங்களை உள்ளிடவும்.' : 'Sign in with your Email, Mobile Number, or Aadhaar to continue.')}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {isRegister ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-sm font-bold text-slate-800 block mb-1.5">
                      {t.fullNameLabel || (lang === 'ta' ? 'முழு பெயர்' : 'Full Name')} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="Karthik Subramanian"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full bg-slate-50/70 text-slate-900 text-sm font-medium rounded-xl pl-10 pr-3.5 py-2.5 sm:py-3 border border-slate-200 focus:border-[#0f172a] focus:bg-white focus:ring-2 focus:ring-[#0f172a]/10 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-800 block mb-1.5">
                      {t.mobileLabel || (lang === 'ta' ? 'கைபேசி எண்' : 'Mobile Number')} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="tel"
                        required
                        placeholder="10-digit mobile"
                        maxLength={10}
                        inputMode="numeric"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: sanitizePhone(e.target.value) })}
                        className="w-full bg-slate-50/70 text-slate-900 text-sm font-medium rounded-xl pl-10 pr-3.5 py-2.5 sm:py-3 border border-slate-200 focus:border-[#0f172a] focus:bg-white focus:ring-2 focus:ring-[#0f172a]/10 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-sm font-bold text-slate-800 block mb-1.5">
                      {t.emailLabel || t.authEmail || (lang === 'ta' ? 'மின்னஞ்சல்' : 'Email Address')} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="user@eseva.gov.in"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-slate-50/70 text-slate-900 text-sm font-medium rounded-xl pl-10 pr-3.5 py-2.5 sm:py-3 border border-slate-200 focus:border-[#0f172a] focus:bg-white focus:ring-2 focus:ring-[#0f172a]/10 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-800 block mb-1.5">
                      {lang === 'ta' ? 'ஆதார் எண்' : 'Aadhaar'} ({lang === 'ta' ? 'விருப்பம்' : 'Optional'})
                    </label>
                    <div className="relative">
                      <ShieldCheck className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="12-digit Aadhaar"
                        maxLength={14}
                        inputMode="numeric"
                        value={formData.aadhaar_no}
                        onChange={(e) => setFormData({ ...formData, aadhaar_no: formatAadhaar(e.target.value) })}
                        className="w-full bg-slate-50/70 text-slate-900 text-sm font-mono font-medium rounded-xl pl-10 pr-3.5 py-2.5 sm:py-3 border border-slate-200 focus:border-[#0f172a] focus:bg-white focus:ring-2 focus:ring-[#0f172a]/10 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="text-sm font-bold text-slate-800 block mb-1.5">
                  {lang === 'ta' ? 'மின்னஞ்சல் / மொபைல் / ஆதார் எண்' : 'Email / Mobile / Aadhaar Number'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder={lang === 'ta' ? 'மின்னஞ்சல் அல்லது மொபைல் எண்' : 'Email, 10-digit mobile or Aadhaar'}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50/70 text-slate-900 text-sm font-medium rounded-xl pl-10 pr-3.5 py-2.5 sm:py-3 border border-slate-200 focus:border-[#0f172a] focus:bg-white focus:ring-2 focus:ring-[#0f172a]/10 outline-none transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-bold text-slate-800 block">
                  {t.passwordLabel || t.authPassword || (lang === 'ta' ? 'கடவுச்சொல்' : 'Password')} <span className="text-rose-500">*</span>
                </label>
                {!isRegister && (
                  <Link to="/forgot-password" className="text-xs sm:text-sm font-bold text-[#155EEF] hover:text-[#087BFF] transition-colors">
                    {t.authForgotPass || (lang === 'ta' ? 'கடவுச்சொல்லை மறந்துவிட்டீர்களா?' : 'Forgot Password?')}
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-slate-50/70 text-[#101D3A] text-sm font-medium rounded-xl pl-10 pr-10 py-2.5 border border-slate-200 focus:border-[#155EEF] focus:bg-white focus:ring-2 focus:ring-[#155EEF]/15 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* DEMO CITIZEN CREDENTIALS QUICK FILL BAR */}
            {!isRegister && (
              <div className="bg-[#F1F6FF] border border-[#155EEF]/15 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 text-[#64748B]">
                  <Info className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
                  <div>
                    <span className="font-bold text-[#061638] block text-[10px]">{lang === 'ta' ? 'டெமோ பயனர்:' : 'Demo Citizen:'}</span>
                    <span className="font-mono text-[10px] text-[#64748B]">user@eseva.gov.in</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAutoFillDemo}
                  className="px-2.5 py-1 bg-white hover:bg-[#155EEF] text-[#155EEF] hover:text-white border border-[#155EEF]/25 rounded-lg font-bold text-[10px] transition-colors cursor-pointer shrink-0"
                >
                  {lang === 'ta' ? 'விவரங்களை நிரப்பு' : 'Fill Demo Details'}
                </button>
              </div>
            )}

            {/* TERMS AND CONDITIONS CHECKBOX FOR REGISTRATION */}
            {isRegister && (
              <div className="flex items-start space-x-2 pt-1 pb-1">
                <input
                  type="checkbox"
                  id="acceptTerms"
                  required
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-3.5 h-3.5 rounded text-[#155EEF] focus:ring-[#155EEF] border-slate-300 cursor-pointer"
                />
                <label htmlFor="acceptTerms" className="text-[11px] text-[#64748B] font-medium leading-tight">
                  {lang === 'ta' ? (
                    <>
                      நான் <Link to="/terms" target="_blank" className="text-[#155EEF] font-bold underline hover:text-[#087BFF]">சேவை விதிகளையும் நிபந்தனைகளையும் (Terms & Conditions)</Link> மற்றும் <Link to="/privacy" target="_blank" className="text-[#155EEF] font-bold underline hover:text-[#087BFF]">தனியுரிமைக் கொள்கையையும்</Link> ஒப்புக்கொள்கிறேன்.
                    </>
                  ) : (
                    <>
                      I agree to the <Link to="/terms" target="_blank" className="text-[#155EEF] font-bold underline hover:text-[#087BFF]">Terms & Conditions</Link> and <Link to="/privacy" target="_blank" className="text-[#155EEF] font-bold underline hover:text-[#087BFF]">Privacy Policy</Link>.
                    </>
                  )}
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full font-extrabold text-xs sm:text-sm py-3.5 rounded-xl shadow-md shadow-[#155EEF]/20 transition-all flex items-center justify-center gap-2 group cursor-pointer bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#071D49] hover:to-[#087BFF] text-white"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#08C7E8]" />
                  <span>{t.msgPleaseWait || (lang === 'ta' ? 'காத்திருக்கவும்...' : 'Authenticating...')}</span>
                </>
              ) : (
                <>
                  <span>{isRegister ? (t.authCreateAccount || (lang === 'ta' ? 'கணக்கை உருவாக்கு' : 'Create Account')) : (t.loginBtn || (lang === 'ta' ? 'உள்நுழைவு' : 'Sign In'))}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#08C7E8] group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Full-Width Light-Blue Secondary Button to Switch Mode */}
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="w-full py-3 rounded-xl bg-[#F1F6FF] hover:bg-blue-100/80 text-[#155EEF] border border-[#155EEF]/20 font-extrabold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            {isRegister
              ? (lang === 'ta' ? 'ஏற்கனவே கணக்கு உள்ளதா? உள்நுழையவும்' : 'Already have an account? Sign In')
              : (lang === 'ta' ? 'புதிய பயனரா? கணக்கை உருவாக்குங்கள்' : 'New here? Create an Account')}
          </button>

        </div>

      </div>
    </div>
  );
}
