import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  FileText, Clock, CheckCircle2, AlertCircle, ArrowLeft, ShieldAlert,
  UserCheck, FileCheck, Download, History, MessageSquare, ExternalLink, Award, Copy, Check, Printer, DollarSign
} from 'lucide-react';
import CertificatePrint from '../components/CertificatePrint';
import ReceiptModal from '../components/ReceiptModal';
import StatusBadge from '../components/StatusBadge';
import Breadcrumbs from '../components/Breadcrumbs';
import { useLanguage } from '../context/LanguageContext';
import { resolveMediaUrl } from '../utils/mediaUrl';

export default function ApplicationDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCertModal, setShowCertModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [copiedAppId, setCopiedAppId] = useState(false);

  const formatFieldLabel = (label, name) => {
    let raw = label || name || '';
    if (!raw) return 'Field';

    const labelMap = {
      'user_name': 'Full Name',
      'full_name': 'Full Name',
      'user_phone': 'Mobile Number',
      'mobile': 'Mobile Number',
      'mobile_number': 'Mobile Number',
      'user_email': 'Email Address',
      'email': 'Email Address',
      'dob': 'Date of Birth',
      'gender': 'Gender',
      'district': 'District',
      'state': 'State',
      'pincode': 'PIN Code',
      'aadhaar_no': 'Aadhaar Number',
      'address': 'Address'
    };

    const lower = String(raw || '').trim().toLowerCase().replace(/:$/, '');
    if (labelMap[lower]) return labelMap[lower];

    let cleaned = String(raw || '').replace(/:$/, '').replace(/_/g, ' ').trim();
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  };

  useEffect(() => {
    fetchApplicationDetails();
  }, [id]);

  const fetchApplicationDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`/api/applications/${id}`, { headers });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error(lang === 'ta' ? 'அனுமதி இல்லை. உங்கள் சொந்த விண்ணப்பங்களை மட்டுமே பார்க்க முடியும்.' : 'Unauthorized access. You can only view your own applications.');
        }
        throw new Error(lang === 'ta' ? 'விண்ணப்ப விவரங்கள் கிடைக்கவில்லை' : 'Application details not found');
      }

      const data = await res.json();
      setDetails(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 py-12 px-4 flex items-center justify-center">
        <div className="bg-white rounded-3xl shadow-sm p-8 text-center max-w-sm w-full space-y-4 border border-slate-200">
          <div className="w-12 h-12 border-4 border-[#155EEF] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-700 font-bold text-xs">{lang === 'ta' ? 'தரவுத்தளத்தில் இருந்து விண்ணப்ப விவரங்கள் பெறப்படுகின்றன...' : 'Retrieving application details from database...'}</p>
        </div>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="min-h-screen bg-slate-100 py-12 px-4 flex items-center justify-center">
        <div className="bg-white rounded-3xl shadow-sm p-8 text-center max-w-md w-full space-y-4 border border-slate-200">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h3 className="text-xl font-black text-slate-900">{lang === 'ta' ? 'அணுகல் கட்டுப்படுத்தப்பட்டது' : 'Access Restricted'}</h3>
          <p className="text-slate-600 text-xs">{error || (lang === 'ta' ? 'விண்ணப்ப விவரங்களை அணுக முடியவில்லை.' : 'Could not access application details.')}</p>
          <Link to="/my-applications" className="inline-flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-extrabold text-sm rounded-xl shadow transition-all">
            <ArrowLeft className="w-4 h-4 text-[#08C7E8]" />
            <span>{t.goToDashboardBtn || (lang === 'ta' ? 'எனது விண்ணப்பங்களுக்கு திரும்பு' : 'Back to My Applications')}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F6FF] py-8 px-4 sm:px-6 lg:px-8 font-sans selection:bg-[#155EEF] selection:text-white">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Breadcrumb with Back Button */}
        <Breadcrumbs
          fallbackPath="/my-applications"
          items={[
            { label: t.myApplicationsNav || (lang === 'ta' ? 'எனது விண்ணப்பங்கள்' : 'My Applications'), path: '/my-applications' },
            { label: details.application_number }
          ]}
        />

        {/* Notice Disclaimer */}
        <div className="bg-[#F1F6FF] border-l-4 border-[#155EEF] p-4 rounded-r-2xl shadow-sm flex items-start space-x-3">
          <ShieldAlert className="w-5 h-5 text-[#155EEF] flex-shrink-0 mt-0.5" />
          <div className="text-xs text-[#071D49] leading-relaxed">
            <span className="font-extrabold">{lang === 'ta' ? 'இ-சேவை அறிவிப்பு: ' : 'E-Seva Facilitation Notice: '}</span>
            {lang === 'ta' ? 'இந்த பதிவு இ-சேவை மூலம் சமர்ப்பிக்கப்பட்ட உங்கள் விண்ணப்பத்தைப் பிரதிபலிக்கிறது. துறை தணிக்கை அதிகாரப்பூர்வ அதிகாரிகளால் கையாளப்படுகிறது.' : 'This record reflects your application submitted through E-Seva. Official department verification is handled by authorized executives.'}
          </div>
        </div>

        {/* Top Summary Banner */}
        <div className="bg-gradient-to-br from-[#061638] via-[#071D49] to-[#155EEF] rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-white/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#08C7E8]/15 rounded-full blur-3xl pointer-events-none"></div>

          <div className="space-y-3 relative z-10">
            <div className="flex items-center space-x-3">
              <StatusBadge status={details.status} />
              <span className="text-xs text-slate-300 font-medium">
                {lang === 'ta' ? 'பதிவு செய்யப்பட்டது:' : 'Logged:'} {new Date(details.created_at || details.submitted_at).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </div>

            <div className="flex items-center space-x-3 flex-wrap gap-y-2">
              <h1 className="text-2xl sm:text-3xl font-black font-mono tracking-wide text-[#08C7E8] select-all">
                {details.application_number}
              </h1>

              <button
                type="button"
                onClick={() => {
                  if (details.application_number) {
                    navigator.clipboard.writeText(details.application_number);
                    setCopiedAppId(true);
                    setTimeout(() => setCopiedAppId(false), 2000);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-1 border ${
                  copiedAppId 
                    ? 'bg-emerald-600 text-white border-emerald-500' 
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
                }`}
              >
                {copiedAppId ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{lang === 'ta' ? 'நகலெடுக்கப்பட்டது!' : 'Copied!'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#08C7E8]" />
                    <span>{lang === 'ta' ? 'நகலெடு' : 'Copy ID'}</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-slate-300 text-xs sm:text-sm font-semibold">
              {details.service_name || (lang === 'ta' ? 'டிஜிட்டல் சேவை' : 'Digital Service')} ({details.category_name || 'E-Seva Category'})
            </p>
          </div>

          <div className="flex items-center space-x-3 flex-wrap gap-2 relative z-10">
            {(details.status === 'Approved' || details.status === 'APPROVED' || details.status === 'Completed' || details.status === 'COMPLETED') && (
              <>
                {details.certificate_url && (
                  <a
                    href={details.certificate_url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="px-5 py-2.5 bg-gradient-to-r from-[#08C7E8] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-black text-sm rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer transform hover:-translate-y-0.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>{lang === 'ta' ? 'சான்றிதழ் பதிவிறக்கம்' : 'Download Certificate'}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowCertModal(true)}
                  className={`px-5 py-2.5 ${details.certificate_url ? 'bg-slate-800 hover:bg-slate-700 text-[#08C7E8] border border-[#08C7E8]/40' : 'bg-gradient-to-r from-[#08C7E8] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white'} font-black text-sm rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer`}
                >
                  <Award className="w-4 h-4" />
                  <span>{lang === 'ta' ? 'சான்றிதழைப் பார் / அச்சிடு' : 'View / Print Certificate'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowReceiptModal(true)}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t.downloadPrintReceipt}</span>
            </button>
          </div>
        </div>

        {/* OFFICIAL VERIFIED CERTIFICATE READY BANNER */}
        {(details.status === 'Completed' || details.status === 'COMPLETED' || details.status === 'Approved' || details.status === 'APPROVED') && (
          <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-xl border-2 border-emerald-500/40 relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-emerald-500/10 pointer-events-none blur-2xl"></div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
              <div className="flex items-start sm:items-center space-x-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 flex items-center justify-center shrink-0 shadow-lg">
                  <Award className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-xs font-black uppercase tracking-wider bg-emerald-500 text-slate-950 px-2.5 py-0.5 rounded-full font-mono">
                      ✓ {lang === 'ta' ? 'அதிகாரப்பூர்வ சான்றிதழ் தயார்' : 'Official Certificate Issued'}
                    </span>
                    {details.certificate_number && (
                      <span className="text-xs font-mono font-bold text-[#08C7E8] bg-white/10 px-2.5 py-0.5 rounded-full border border-white/20">
                        {details.certificate_number}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    {lang === 'ta' ? 'உங்கள் அதிகாரப்பூர்வ சான்றிதழ் தயாராக உள்ளது!' : 'Your Official Certificate is Ready!'}
                  </h3>
                  <p className="text-xs text-emerald-100/90 max-w-xl">
                    {details.certificate_url
                      ? (lang === 'ta' ? 'அலுவலகத்தால் சரிபார்க்கப்பட்டு பதிவேற்றப்பட்ட அசல் சான்றிதழ் ஆவணம் கீழே பதிவிறக்கம் செய்யத் தயாராக உள்ளது.' : 'Official verified certificate document uploaded by the desk officer is ready for instant download.')
                      : (lang === 'ta' ? 'விண்ணப்பம் நிறைவுபெற்று சான்றிதழ் எண் ஒதுக்கப்பட்டுள்ளது. கீழே உள்ள பட்டனைப் பயன்படுத்தி சான்றிதழைப் பார்க்கலாம்/அச்சிடலாம்.' : 'Application is completed and verified. You can view, download, or print the certificate below.')}
                  </p>
                  {details.admin_remarks && (
                    <div className="pt-1">
                      <span className="text-xs text-emerald-200/90 bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-500/30 inline-block font-mono">
                        📝 {details.admin_remarks}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-3 shrink-0">
                {details.certificate_url ? (
                  <>
                    <a
                      href={details.certificate_url}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className="px-6 py-3.5 bg-gradient-to-r from-[#08C7E8] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl transition-all flex items-center space-x-2 transform hover:-translate-y-0.5 cursor-pointer"
                    >
                      <Download className="w-5 h-5" />
                      <span>{lang === 'ta' ? 'சான்றிதழைப் பதிவிறக்கவும்' : 'Download Certificate File'}</span>
                    </a>
                    <a
                      href={details.certificate_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-3.5 bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm rounded-2xl border border-white/20 transition-all flex items-center space-x-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{lang === 'ta' ? 'பார்க்க' : 'View File'}</span>
                    </a>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCertModal(true)}
                    className="px-6 py-3.5 bg-gradient-to-r from-[#08C7E8] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl transition-all flex items-center space-x-2 cursor-pointer"
                  >
                    <Award className="w-5 h-5" />
                    <span>{lang === 'ta' ? 'சான்றிதழைப் பார் / அச்சிடு' : 'View / Print Certificate'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Application Rejection Banner */}
        {details.status?.toUpperCase() === 'REJECTED' && (
          <div className="p-5 bg-rose-50 border-2 border-rose-300 rounded-2xl space-y-2 text-xs text-rose-950 shadow-sm animate-pulse">
            <div className="flex items-center space-x-2 font-black text-sm text-rose-700 uppercase tracking-wider">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{lang === 'ta' ? 'விண்ணப்பம் நிராகரிக்கப்பட்டது' : 'Application Rejected by E-Seva Officer'}</span>
            </div>
            <div className="bg-white p-3.5 rounded-xl border border-rose-200 shadow-inner">
              <span className="font-extrabold text-rose-900 block text-xs uppercase tracking-wider mb-1">
                {lang === 'ta' ? 'அதிகாரப்பூர்வ நிராகரிப்பு காரணம்:' : 'Official Reason for Rejection:'}
              </span>
              <p className="font-bold text-xs text-rose-800 leading-relaxed">
                "{details.admin_remarks || (lang === 'ta' ? 'காரணம் குறிப்பிடப்படவில்லை. உதவி மையத்தை தொடர்பு கொள்ளவும்.' : 'No specific reason provided by officer. Please contact support desk.')}"
              </p>
            </div>
          </div>
        )}

        {/* Action Required Banner */}
        {(details.status === 'ACTION_REQUIRED' || details.status === 'Action Required') && (
          <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl space-y-2 text-xs text-rose-900 shadow-sm">
            <div className="flex items-center space-x-2 font-bold text-sm text-rose-700">
              <AlertCircle className="w-5 h-5" />
              <span>{lang === 'ta' ? 'நடவடிக்கை தேவை: அதிகாரியிடமிருந்து கேள்விகள் உள்ளன' : 'Action Required: Verification Query from E-Seva Officer'}</span>
            </div>
            <p>
              {lang === 'ta' ? 'நீங்கள் பதிவேற்றிய சான்று ஆவணங்களில் ஒன்று அல்லது அதற்கு மேற்பட்டவை மீண்டும் பதிவேற்றம் செய்யப்பட வேண்டும்.' : 'One or more of your uploaded proof documents require re-upload or clarification.'}
            </p>
          </div>
        )}

        {/* TWO COLUMN WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT MAIN COLUMN */}
          <div className="lg:col-span-2 space-y-6">

            {/* Section 1: Applicant Information */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b pb-3 border-slate-100 flex items-center space-x-2">
                <UserCheck className="w-4 h-4 text-[#155EEF]" />
                <span>{t.applicantInfoSection}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">{t.fullName}</span>
                  <span className="font-extrabold text-slate-900 text-sm block truncate">{details.user_name || 'N/A'}</span>
                </div>
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">{t.mobileNumber}</span>
                  <span className="font-extrabold text-slate-900 text-sm block font-mono">{details.user_phone || 'N/A'}</span>
                </div>
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">{t.emailAddress}</span>
                  <span className="font-extrabold text-slate-900 text-sm block truncate">{details.user_email || 'N/A'}</span>
                </div>
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">{t.totalFeeLabel}</span>
                  <span className="font-extrabold text-emerald-600 text-sm block font-mono">₹{details.total_fee || 0}</span>
                </div>
              </div>
            </div>

            {/* Section 2: Submitted Application Details */}
            {(() => {
              const seenNormalizedKeys = new Set();
              const validFieldValues = [];

              (details.field_values || []).forEach(fv => {
                if (!fv) return;
                const rawKey = (fv.field_name || fv.field_label || '').trim();
                const val = fv.value;

                if (!rawKey) return;

                // Normalized key for strict deduplication (lowercase, letters/digits only)
                const normKey = rawKey.toLowerCase().replace(/[^a-z0-9]/g, '');

                // 1. Exclude base fields already shown in Applicant Information section above
                const baseKeysToIgnore = ['username', 'fullname', 'userphone', 'mobile', 'mobilenumber', 'useremail', 'email'];
                if (baseKeysToIgnore.includes(normKey)) return;

                // 2. Exclude empty or "N/A" / "null" values
                if (val === undefined || val === null) return;
                const strVal = String(val).trim();
                if (!strVal || strVal === 'N/A' || strVal === 'null' || strVal === 'undefined') return;

                // 3. Deduplicate: Skip if we have already rendered this normalized field!
                if (seenNormalizedKeys.has(normKey)) return;
                seenNormalizedKeys.add(normKey);

                validFieldValues.push({
                  field_name: fv.field_name,
                  field_label: fv.field_label || fv.field_name,
                  value: strVal
                });
              });

              return (
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b pb-3 border-slate-100 flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-[#155EEF]" />
                    <span>{lang === 'ta' ? 'சமர்ப்பிக்கப்பட்ட சேவை விவரங்கள்' : 'Submitted Service Details'}</span>
                  </h3>

                  {validFieldValues.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      {validFieldValues.map((fv, idx) => (
                        <div key={idx} className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2 hover:border-slate-300 transition-all shadow-2xs">
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                            {formatFieldLabel(fv.field_label, fv.field_name)}
                          </span>
                          <span className="font-extrabold text-slate-900 text-sm block leading-snug break-words">
                            {fv.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600 font-medium">
                      {lang === 'ta' ? 'கூடுதல் சேவை விவரங்கள் எதுவும் பதிவு செய்யப்படவில்லை.' : 'No additional service particulars logged.'}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Section 3: Uploaded Documents */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b pb-3 border-slate-100 flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>Uploaded Proof Documents</span>
                </span>
                <span className="text-xs font-semibold text-slate-500">Protected Document Access</span>
              </h3>

              {/* OFFICIAL VERIFIED CERTIFICATE ISSUED CARD */}
              {(details.status === 'Completed' || details.status === 'COMPLETED' || details.certificate_url) && (
                <div className="p-4 bg-emerald-50 border-2 border-emerald-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-black flex items-center justify-center shrink-0 shadow-sm">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-slate-900 text-xs">
                          {lang === 'ta' ? 'அதிகாரப்பூர்வ சான்றிதழ் (வழங்கப்பட்டது)' : 'Official Issued Certificate'}
                        </span>
                        <span className="text-xs bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded-full uppercase">
                          {details.certificate_number || 'Issued'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-medium">
                        {details.certificate_url
                          ? (lang === 'ta' ? 'அதிகாரப்பூர்வ ஆவணம் பதிவிறக்கம் செய்யக் கிடைக்கிறது.' : 'Official verified certificate file attached by admin.')
                          : (lang === 'ta' ? 'சான்றிதழ் சரிபார்க்கப்பட்டு வழங்கப்பட்டுள்ளது.' : 'Official verified certificate issued.')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {details.certificate_url && (
                      <a
                        href={details.certificate_url}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow transition-colors flex items-center gap-1.5 shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>{lang === 'ta' ? 'பதிவிறக்கம்' : 'Download File'}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowCertModal(true)}
                      className="px-3.5 py-2 bg-gradient-to-r from-[#08C7E8] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-1.5 shrink-0"
                    >
                      <Award className="w-4 h-4" />
                      <span>{lang === 'ta' ? 'பார் / அச்சிடு' : 'View / Print'}</span>
                    </button>
                  </div>
                </div>
              )}

              {details.documents && details.documents.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  {details.documents.map((doc, idx) => {
                    const isVerified = doc.verification_status === 'Verified';
                    const isRejected = doc.verification_status === 'Rejected';

                    const handleReplaceFile = async (selectedFile) => {
                      if (!selectedFile) return;
                      try {
                        const formData = new FormData();
                        formData.append('file', selectedFile);

                        const token = localStorage.getItem('token');
                        const headers = {};
                        if (token) headers.Authorization = `Bearer ${token}`;

                        const res = await fetch(`/api/documents/${doc.id}/replace`, {
                          method: 'POST',
                          headers,
                          body: formData
                        });

                        if (!res.ok) {
                          const errData = await res.json();
                          throw new Error(errData.error || 'Failed to replace document');
                        }

                        alert('Document replaced successfully!');
                        fetchApplicationDetails();
                      } catch (err) {
                        alert(`Error: ${err.message}`);
                      }
                    };

                    return (
                      <div key={idx} className={`p-4 bg-slate-50 border ${isRejected ? 'border-rose-300 bg-rose-50/30' : isVerified ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'} rounded-2xl space-y-3`}>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 text-sm block">{doc.document_name}</span>
                          <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                            isVerified
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : isRejected
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}>
                            {isVerified ? '✓ Verified' : isRejected ? '⚠ Rejected' : 'Pending Verification'}
                          </span>
                        </div>

                        <div className="text-sm text-slate-600 font-mono truncate">
                          File: {doc.original_filename || doc.file_name}
                        </div>

                        {isRejected && (
                          <div className="p-3 bg-rose-100/80 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1">
                            <div className="font-bold flex items-center space-x-1">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Rejection Reason:</span>
                            </div>
                            <p className="leading-relaxed">{doc.rejection_reason || 'Document copy is unclear. Please upload a clearer copy.'}</p>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                          <div className="flex items-center space-x-2">
                            <a
                              href={resolveMediaUrl(`/api/documents/${doc.id}/preview`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-bold text-xs rounded-xl flex items-center space-x-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-[#08C7E8]" />
                              <span>Preview</span>
                            </a>

                            <a
                              href={resolveMediaUrl(`/api/documents/${doc.id}/download`)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 flex items-center space-x-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          </div>

                          {(isRejected || details.status === 'DRAFT') && (
                            <label className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer flex items-center space-x-1">
                              <span>Replace</span>
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={e => e.target.files[0] && handleReplaceFile(e.target.files[0])}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-600">No proof documents attached.</p>
              )}
            </div>

            {/* Section 4: Audit Status Timeline & Admin Remarks */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b pb-3 border-slate-100 flex items-center space-x-2">
                <History className="w-4 h-4 text-[#155EEF]" />
                <span>Application Status Audit History</span>
              </h3>

              {details.history && details.history.length > 0 ? (
                <div className="relative border-l-2 border-slate-200 ml-3 space-y-4 pl-6 py-2">
                  {details.history.map((hist, idx) => (
                    <div key={idx} className="relative">
                      <div className="w-3 h-3 bg-[#155EEF] rounded-full absolute -left-[31px] top-1 ring-4 ring-white"></div>
                      <div className="text-xs space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 uppercase">{hist.status}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-500">{new Date(hist.created_at).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-200">{hist.admin_remarks}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600">No status updates logged yet.</p>
              )}
            </div>

          </div>

          {/* RIGHT SIDEBAR COLUMN */}
          <div className="space-y-6">
            
            {/* Payment Summary */}
            {(() => {
              const feeAmount = Number(details.total_fee !== undefined && details.total_fee !== null ? details.total_fee : 50);
              const isFreeService = feeAmount === 0;
              const appStatusUpper = (details.status || '').toUpperCase();
              const rawPayStatus = (details.payment_status || details.payment?.payment_status || details.payment?.status || '').toUpperCase();

              const isExplicitPending =
                appStatusUpper === 'PAYMENT_PENDING' ||
                rawPayStatus === 'PENDING' ||
                rawPayStatus === 'UNPAID' ||
                rawPayStatus === 'FAILED' ||
                rawPayStatus === 'INITIATED';

              const isExplicitPaid =
                ['PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED'].includes(rawPayStatus) ||
                (details.payment && ['PAID', 'COMPLETED', 'SUCCESS'].includes((details.payment.status || details.payment.payment_status || '').toUpperCase()));

              const isPaid = isExplicitPaid || (!isExplicitPending && isFreeService) || (!isExplicitPending && ['APPROVED', 'COMPLETED', 'DISPATCHED'].includes(appStatusUpper));

              const isDeskPaid = isPaid && (
                (details.payment?.payment_method && details.payment.payment_method.toLowerCase().includes('desk')) ||
                (details.payment_method && details.payment_method.toLowerCase().includes('desk')) ||
                (details.payment?.payment_gateway && details.payment.payment_gateway.toLowerCase().includes('desk'))
              );

              return (
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <DollarSign className={`w-4 h-4 ${isPaid ? 'text-emerald-600' : isFreeService ? 'text-blue-600' : 'text-amber-500'}`} />
                      <span>Payment Summary</span>
                    </h3>
                    <span className={`text-xs font-extrabold uppercase px-2 py-0.5 rounded-full ${
                      isPaid ? 'bg-emerald-100 text-emerald-800' : isFreeService ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {isPaid ? (isDeskPaid ? 'Desk Paid' : 'Online Paid') : isFreeService ? 'Free' : 'Pending'}
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-200">
                      <span className="text-slate-500 font-semibold">Service Fee</span>
                      <span className="font-extrabold text-slate-900 text-sm">
                        {isFreeService ? 'FREE (₹0)' : `₹${feeAmount}`}
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-200">
                      <span className="text-slate-500 font-semibold">Payment Status</span>
                      {isPaid ? (
                        <span className="font-bold text-emerald-700 uppercase flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline shrink-0" />
                          <span>PAID {isDeskPaid ? '(Desk / Cash)' : '(Online)'}</span>
                        </span>
                      ) : isFreeService ? (
                        <span className="font-bold text-blue-700 uppercase flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 inline shrink-0" />
                          <span>FREE (No Fee)</span>
                        </span>
                      ) : (
                        <span className="font-bold text-amber-600 uppercase flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5 text-amber-500 inline shrink-0 animate-pulse" />
                          <span>PENDING (Unpaid)</span>
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-200">
                      <span className="text-slate-500 font-semibold">Gateway</span>
                      <span className="font-bold text-slate-800">
                        {isPaid
                          ? (details.payment?.payment_gateway || details.payment_gateway || details.payment?.payment_method || details.payment_method || 'PhonePe PG')
                          : (details.payment_gateway || details.payment_method || 'PhonePe PG (Pending Payment)')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Officer Chat Support */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <MessageSquare className="w-4 h-4 text-[#155EEF]" />
                  <span>Officer Support Chat</span>
                </h3>
              </div>

              <ApplicationChatBox applicationId={details.id} />
            </div>

          </div>

        </div>

        {/* Certificate Modal */}
        {showCertModal && (
          <CertificatePrint
            application={details}
            onClose={() => setShowCertModal(false)}
          />
        )}

        {/* Receipt Print Modal */}
        {showReceiptModal && (
          <ReceiptModal
            application={details}
            onClose={() => setShowReceiptModal(false)}
          />
        )}

      </div>
    </div>
  );
}

function ApplicationChatBox({ applicationId }) {
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 10000);
    return () => clearInterval(interval);
  }, [applicationId]);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/applications/${applicationId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data || []);
      }
    } catch (e) {}
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMsg.trim()) return;

    try {
      setLoading(true);
      const res = await fetch(`/api/applications/${applicationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: newMsg, senderType: 'USER' })
      });
      if (res.ok) {
        setNewMsg('');
        fetchMessages();
      }
    } catch (e) {} finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="max-h-64 overflow-y-auto bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs">
            No messages sent yet. Send a message if you have questions regarding document verification or status.
          </div>
        ) : (
          messages.map((m, i) => {
            const isUser = m.senderType === 'USER';
            return (
              <div key={i} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-md p-3 rounded-2xl text-xs ${
                  isUser
                    ? 'bg-gradient-to-r from-[#061638] to-[#155EEF] text-white rounded-tr-none'
                    : 'bg-white text-slate-900 border border-slate-200 rounded-tl-none shadow-sm'
                }`}>
                  <div className="flex items-center space-x-2 text-xs opacity-80 mb-1 font-mono font-bold">
                    <span>{m.senderName || (isUser ? 'Applicant' : 'Admin Officer')}</span>
                    <span>•</span>
                    <span>{new Date(m.createdAt || m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="leading-relaxed">{m.message}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSendMessage} className="flex gap-2">
        <input
          type="text"
          placeholder="Type a message..."
          value={newMsg}
          onChange={(e) => setNewMsg(e.target.value)}
          className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 outline-none focus:border-[#155EEF]"
        />
        <button
          type="submit"
          disabled={loading || !newMsg.trim()}
          className="px-4 py-2.5 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] disabled:opacity-50 text-white font-extrabold text-sm rounded-xl shadow transition-all"
        >
          Send
        </button>
      </form>
    </div>
  );
}
