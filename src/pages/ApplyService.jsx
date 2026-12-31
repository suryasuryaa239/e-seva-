import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { 
  ShieldAlert, FileText, Upload, CheckCircle2, ArrowRight, ArrowLeft,
  AlertCircle, Lock, Info, Save, Edit3, Check, FileCheck, UserCheck, Clock, Download,
  Phone, Mail, HelpCircle, Shield, Sparkles, Building, CreditCard, QrCode, Building2, Wallet,
  Copy, Printer, ExternalLink, User, Camera, Eye, X, Maximize2, ShieldCheck, RefreshCw, PenTool,
  Fingerprint, MapPin, Calendar, Smartphone, Map, FolderPlus, ListFilter
} from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import CameraCaptureModal from '../components/CameraCaptureModal';
import ReceiptModal from '../components/ReceiptModal';
import { optimizeAndValidateDocument, ACCEPTED_INPUT_TYPES } from '../utils/imageOptimizer';
import { 
  sanitizePhone, formatAadhaar, cleanAadhaar, sanitizePincode, 
  formatPAN, formatVoterID, sanitizeRationCard, getFieldConstraints 
} from '../utils/formFormatters';
import { getServiceDefinition, DEFAULT_SERVICES_MAP, getLocalizedService } from '../data/servicesCatalogData';
import { getLocalizedSectionTitle, getLocalizedFieldLabel, getLocalizedOption, getLocalizedPlaceholder, getLocalizedDocName, getLocalizedDocDesc } from '../utils/localizationHelpers';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isGuestApplyAllowedParam, hasCitizenSession, isValidStoredAuthValue } from '../utils/guestApplyAccess';

export function isDocMandatory(doc) {
  if (!doc) return false;
  // If explicitly 0, '0', false, 'false' -> Optional
  if (doc.is_required === 0 || doc.is_required === false || doc.is_required === '0' || doc.is_required === 'false') return false;
  if (doc.required === 0 || doc.required === false || doc.required === '0' || doc.required === 'false') return false;

  // Textual check: if title or description mentions (Optional) or விருப்பத்தேர்வு
  const docText = `${doc.document_name || doc.name || ''} ${doc.description || ''}`.toLowerCase();
  if (docText.includes('(optional)') || docText.includes('optional') || docText.includes('விருப்பத்தேர்வு')) {
    if (doc.is_required !== 1 && doc.is_required !== true && doc.is_required !== '1' && doc.is_required !== 'true' &&
        doc.required !== 1 && doc.required !== true && doc.required !== '1' && doc.required !== 'true') {
      return false;
    }
  }

  // If explicitly 1, '1', true, 'true' -> Mandatory
  if (doc.is_required === 1 || doc.is_required === true || doc.is_required === '1' || doc.is_required === 'true') return true;
  if (doc.required === 1 || doc.required === true || doc.required === '1' || doc.required === 'true') return true;

  return true;
}

export function isFieldRequired(f) {
  if (!f) return false;
  if (f.is_required === 0 || f.is_required === false || f.is_required === '0' || f.is_required === 'false') return false;
  if (f.required === 0 || f.required === false || f.required === '0' || f.required === 'false') return false;
  if (f.is_required === 1 || f.is_required === true || f.is_required === '1' || f.is_required === 'true') return true;
  if (f.required === 1 || f.required === true || f.required === '1' || f.required === 'true') return true;
  return true;
}

const PRIMARY_APPLICANT_KEYS = new Set([
  'user_name', 'full_name', 'applicant_name', 'name',
  'user_phone', 'mobile_number', 'mobile', 'phone', 'phone_number',
  'user_email', 'email', 'email_id',
  'aadhaar_no', 'aadhaar_number', 'aadhaar'
]);

export default function ApplyService() {
  const { lang, t } = useLanguage();
  const { slug, serviceId } = useParams();
  const serviceParam = slug || serviceId;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draftId');
  const stepParam = searchParams.get('step');

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Wizard Step State with URL searchParam and SessionStorage persistence (1: Details, 2: Documents, 3: Review, 4: Payment, 5: Success)
  const savedStep = serviceParam ? sessionStorage.getItem(`eseva_step_${serviceParam}`) : null;
  const initialStep = stepParam ? parseInt(stepParam, 10) : (savedStep ? parseInt(savedStep, 10) : 1);
  const [currentStep, setCurrentStep] = useState(!isNaN(initialStep) && initialStep >= 1 && initialStep <= 5 ? initialStep : 1);

  // Central Step Changer to ensure URL and SessionStorage stay in sync on refresh
  const changeStep = (nextStep) => {
    const validStep = Math.min(Math.max(nextStep, 1), 5);
    setCurrentStep(validStep);
    if (serviceParam) {
      sessionStorage.setItem(`eseva_step_${serviceParam}`, validStep);
    }
    setSearchParams(prev => {
      const nextParams = new URLSearchParams(prev);
      nextParams.set('step', validStep);
      return nextParams;
    }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [paymentTermsAccepted, setPaymentTermsAccepted] = useState(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState({
    payment_notice_ta: "முக்கிய கட்டண அறிவிப்பு: ஆன்லைன் கட்டணம் செலுத்துவதற்கு முன் உங்கள் விண்ணப்பப் படிவம் மற்றும் சான்று ஆவணங்கள் அனைத்தும் சரியானவை என்பதைச் சரிபார்க்கவும். அதிகாரி பரிசீலனை தொடங்கிய பின்னர் சேவைக் கட்டணம் திரும்ப வழங்கப்படாது.",
    payment_notice_en: "Important Payment Notice: Please verify that all your application form inputs and uploaded proof documents are clear and authentic before proceeding to payment. Service facilitation charges are non-refundable once desk review has commenced.",
    payment_terms_enabled: true,
    service_form_bg: '#f8fafc',
    service_card_bg: '#ffffff',
    service_form_border: '#e2e8f0',
    service_form_title_color: '#334155'
  });

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data) setSiteSettings(prev => ({ ...prev, ...data }));
      })
      .catch(() => {});
  }, []);

  // Application Draft Reference
  const [draftId, setDraftId] = useState(draftIdParam || null);
  const [draftAppNumber, setDraftAppNumber] = useState(null);
  const [submittedApp, setSubmittedApp] = useState(null);
  const [copiedAppId, setCopiedAppId] = useState(false);

  // Form Field State
  const [applicantInfo, setApplicantInfo] = useState({
    user_name: '',
    dob: '',
    gender: 'Male',
    user_phone: '',
    user_email: '',
    address: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: ''
  });

  const [fieldValues, setFieldValues] = useState({});
  const [files, setFiles] = useState({});

  // Form Data Session Storage Auto-Cache for seamless browser reloads
  useEffect(() => {
    if (!serviceParam) return;
    try {
      const cached = sessionStorage.getItem(`eseva_form_${serviceParam}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.applicantInfo) setApplicantInfo(prev => ({ ...prev, ...parsed.applicantInfo }));
        if (parsed.fieldValues) setFieldValues(prev => ({ ...prev, ...parsed.fieldValues }));
      }
    } catch (e) {}
  }, [serviceParam]);

  useEffect(() => {
    if (!serviceParam) return;
    try {
      sessionStorage.setItem(`eseva_form_${serviceParam}`, JSON.stringify({ applicantInfo, fieldValues }));
    } catch (e) {}
  }, [applicantInfo, fieldValues, serviceParam]);
  
  // Camera Capture Modal State
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [activeCameraDoc, setActiveCameraDoc] = useState(null);
  const [activeCameraMaxMB, setActiveCameraMaxMB] = useState(5);
  // Document Preview Modal State
  const [previewModalDoc, setPreviewModalDoc] = useState(null);
  // Receipt Preview & Print Modal State
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  // Image & Document Optimization in-progress state per document
  const [optimizingDocs, setOptimizingDocs] = useState({});
  
  // Validation Errors State
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSavedMessage, setDraftSavedMessage] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const parseOptions = (opts) => {
    if (!opts) return [];
    if (Array.isArray(opts)) return opts;
    if (typeof opts === 'string') {
      try {
        const parsed = JSON.parse(opts);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
      return opts.split(',').map(s => s.trim()).filter(Boolean);
    }
    return [];
  };

  const getDefaultFieldOptions = (field, serviceSlug = '') => {
    const key = String(field?.field_name || field?.name || '').toLowerCase().trim();
    const label = String(field?.field_label || field?.label || '').toLowerCase().trim();
    const slug = String(serviceSlug || '').toLowerCase().trim();

    if (key.includes('gender') || label.includes('gender')) {
      return ['Male', 'Female', 'Transgender'];
    }
    if (key === 'marital_status' || label.includes('marital')) {
      return ['Single', 'Married', 'Divorced', 'Widowed'];
    }
    if (key === 'caste_category' || label.includes('community')) {
      return ['OC (General)', 'BC', 'BCM', 'MBC / DNC', 'SC', 'SCA', 'ST'];
    }
    if (key === 'sterilization_status' || label.includes('sterilization')) {
      return ['Yes - Government Hospital', 'Yes - Private Hospital', 'No'];
    }
    if (key === 'correction_type') {
      if (slug.includes('voter')) {
        return ['Address Shift (Within Constituency)', 'Address Shift (Outside Constituency)', 'Name / Age / Gender Correction', 'Photo Replacement'];
      }
      return ['Name Correction', 'Father Name Correction', 'Date of Birth Correction', 'Photo / Signature Update', 'Address Update'];
    }
    if (key === 'reason') {
      if (slug.includes('pan')) return ['Lost PAN Card', 'Damaged / Torn PAN Card', 'Stolen PAN Card'];
      if (slug.includes('deletion')) return ['Shifted Permanently', 'Deceased', 'Duplicate Entry', 'Not Eligible'];
      if (slug.includes('voter')) return ['Lost / Misplaced', 'Damaged / Destroyed', 'Old Black & White Card Upgrade'];
      if (slug.includes('ration') || slug.includes('head')) return ['Demise of Family Head', 'Senior Member Transfer', 'Mutual Family Consent', 'Marriage / Separation'];
      return ['Lost / Misplaced', 'Damaged', 'Correction / Update Required', 'Other'];
    }
    if (key === 'purpose') {
      if (slug.includes('solvency')) return ['Government Tender / Contract', 'Bank Loan / Guarantee', 'Business Licensing', 'Court / Legal Bail', 'Other Official Purpose'];
      if (slug.includes('unmarried')) return ['Employment / Recruitment', 'Passport / Visa', 'Marriage Registration', 'Government Welfare Scheme', 'Other Official Purpose'];
      return ['Higher Education / College Admission', 'State Government Employment', 'Passport / Visa', 'Scholarship / Welfare Scheme', 'Other Official Purpose'];
    }
    if (key === 'reason_for_reissue') {
      return ['Validity Expired / Expiring Soon', 'Pages Exhausted', 'Change in Personal Particulars', 'Lost / Stolen Passport', 'Damaged Passport'];
    }
    if (key === 'country_applying_for') {
      return ['United Arab Emirates (UAE)', 'Saudi Arabia', 'Singapore', 'Malaysia', 'United Kingdom (UK)', 'United States (USA)', 'Canada', 'Australia', 'Qatar', 'Kuwait', 'Oman', 'Other Country'];
    }
    if (key === 'vehicle_class') {
      if (slug.includes('fastag')) {
        return ['Car / Jeep / Van (Class 4)', 'Light Commercial Vehicle (LCV)', 'Bus / Truck (2-Axle)', '3-Axle Commercial Vehicle', 'Heavy Construction / Multi-Axle'];
      }
      return ['MCWG (Motorcycle with Gear)', 'MCWOG (Scooter / Without Gear)', 'LMV (Car / Light Motor Vehicle)', 'MCWG + LMV (Both Two & Four Wheeler)', 'Transport / Commercial Vehicle'];
    }
    if (key === 'transfer_reason') {
      return ['Sale of Vehicle', 'Succession / Inheritance (Owner Deceased)', 'Transfer to Family Member', 'Public Auction Purchase'];
    }
    if (key === 'business_type') {
      if (slug.includes('fssai')) {
        return ['Restaurant / Hotel / Cafe', 'Retailer / Grocery / Supermarket', 'Manufacturer / Food Processor', 'Caterer / Cloud Kitchen', 'Distributor / Wholesaler', 'Hawker / Petty Food Business'];
      }
      return ['Manufacturing', 'Services', 'Trading (Wholesale / Retail)'];
    }
    if (key === 'constitution_type') {
      return ['Proprietorship', 'Partnership Firm', 'Private Limited Company', 'LLP (Limited Liability Partnership)', 'Hindu Undivided Family (HUF)', 'Trust / Society'];
    }
    if (key === 'trade_category') {
      return ['Retail Shop / Showroom', 'Food & Beverage / Hotel', 'Manufacturing / Workshop', 'Service Center / Clinic / Salon', 'Warehouse / Godown', 'Other Commercial Trade'];
    }
    if (key === 'premises_type') {
      return ['Owned Property', 'Rented / Leased Property', 'Family / Consent Property'];
    }
    if (key === 'connection_type') {
      return ['Domestic (Home)', 'Commercial (Shop / Office)', 'Industrial', 'Agricultural'];
    }
    if (key === 'tariff_category') {
      return ['Tariff I-A (Domestic)', 'Tariff V (Commercial)', 'Tariff III-B (Industrial)', 'Tariff IV (Agriculture)'];
    }
    if (key === 'property_type') {
      return ['Residential House / Flat', 'Commercial Building / Shop', 'Vacant Land / Plot', 'Industrial Building'];
    }
    if (key === 'action_type') {
      return ['Add New Family Member', 'Remove / Delete Member', 'Correct Member Name / Age'];
    }
    if (key === 'relationship') {
      return ['Spouse (Husband / Wife)', 'Son', 'Daughter', 'Father', 'Mother', 'Brother / Sister', 'Other Dependent'];
    }
    return [];
  };

  const getFieldIcon = (fieldKey = '', fieldType = '') => {
    const k = String(fieldKey).toLowerCase();
    const t = String(fieldType).toLowerCase();
    if (k.includes('aadhaar') || k.includes('aadhar')) return Fingerprint;
    if (k.includes('phone') || k.includes('mobile') || t === 'phone') return Smartphone;
    if (k.includes('email') || t === 'email') return Mail;
    if (k.includes('district') || k.includes('state')) return Map;
    if (k.includes('pin') || k.includes('address') || k.includes('street') || k.includes('area') || k.includes('village') || k.includes('taluk') || k.includes('city')) return MapPin;
    if (k.includes('dob') || k.includes('date') || t === 'date') return Calendar;
    if (k.includes('pan') || k.includes('voter') || k.includes('epic') || k.includes('ration') || k.includes('card') || k.includes('licence') || k.includes('license')) return CreditCard;
    if (t === 'select' || t === 'dropdown') return ListFilter;
    if (k.includes('name') || k.includes('father') || k.includes('mother') || k.includes('spouse') || k.includes('husband') || k.includes('user')) return User;
    return FileText;
  };

  const { user, admin, userToken, loading: authLoading } = useAuth();
  const { addToast } = useToast();
  const isCitizenAuthenticated = hasCitizenSession(user, userToken);
  const isGuestAllowed = isGuestApplyAllowedParam(serviceParam, service);

  useEffect(() => {
    fetchService();
  }, [serviceParam, lang]);

  // Sync logged-in user session profile details to applicant form state
  useEffect(() => {
    const activeUser = user || admin;

    if (activeUser) {
      setApplicantInfo(prev => ({
        ...prev,
        user_name: prev.user_name || activeUser.name || activeUser.user_name || '',
        user_email: prev.user_email || activeUser.email || activeUser.user_email || '',
        user_phone: prev.user_phone || activeUser.phone || activeUser.mobile || activeUser.phone_number || '',
        aadhaar_no: prev.aadhaar_no || activeUser.aadhaar_no || activeUser.aadhaar || '',
        address: prev.address || activeUser.address || '',
        district: prev.district || activeUser.district || '',
        state: prev.state || activeUser.state || 'Tamil Nadu',
        pincode: prev.pincode || activeUser.pincode || ''
      }));
    }
  }, [user, admin]);

  // Fetch and Restore Draft Application Data (pre-filling fields & restoring current step)
  useEffect(() => {
    const activeDraftId = draftIdParam || draftId;
    if (!activeDraftId) return;

    const loadDraftData = async () => {
      try {
        const rawToken = userToken || localStorage.getItem('token') || localStorage.getItem('eseva_user_token');
        const headers = {};
        if (isValidStoredAuthValue(rawToken)) headers.Authorization = `Bearer ${rawToken}`;

        const res = await fetch(`/api/applications/${activeDraftId}`, { headers });
        if (!res.ok) return;

        const data = await res.json();
        if (!data) return;

        setDraftId(data.id);

        // 1. Restore Saved Wizard Step if not explicitly set in URL
        if (data.current_step && !stepParam) {
          const stepNum = parseInt(data.current_step, 10);
          if (!isNaN(stepNum) && stepNum >= 1 && stepNum <= 4) {
            changeStep(stepNum);
          }
        }

        // 2. Restore Primary Applicant Info base fields
        setApplicantInfo(prev => ({
          ...prev,
          user_name: data.user_name || prev.user_name || '',
          user_email: data.user_email || prev.user_email || '',
          user_phone: data.user_phone || prev.user_phone || '',
          aadhaar_no: data.aadhaar_no || prev.aadhaar_no || '',
          address: data.address || prev.address || '',
          district: data.district || prev.district || '',
          state: data.state || prev.state || 'Tamil Nadu',
          pincode: data.pincode || prev.pincode || ''
        }));

        // 3. Restore Dynamic & Custom Field Values with Key Normalization
        if (Array.isArray(data.field_values) && data.field_values.length > 0) {
          const restoredFields = {};
          const restoredApplicantInfo = {};

          const keyAliasMap = {
            'district': 'district',
            'District': 'district',
            'state': 'state',
            'State': 'state',
            'pincode': 'pincode',
            'Pincode': 'pincode',
            '6-digit pin code': 'pincode',
            '6-digit pincode': 'pincode',
            'pin code': 'pincode',
            'pincode / zip': 'pincode',
            'aadhaar_no': 'aadhaar_no',
            'aadhaar_number': 'aadhaar_no',
            '12-digit aadhaar number': 'aadhaar_no',
            'user_name': 'user_name',
            'full_name': 'user_name',
            'full name (as in aadhaar)': 'user_name',
            'applicant name': 'user_name',
            'user_phone': 'user_phone',
            'mobile_number': 'user_phone',
            'mobile': 'user_phone',
            'mobile number': 'user_phone',
            'user_email': 'user_email',
            'email': 'user_email',
            'email address': 'user_email',
            'address': 'address',
            'residential address': 'address'
          };

          const fieldIdToNameMap = {};
          const fieldLabelToNameMap = {};
          if (service && service.fields) {
            service.fields.forEach(f => {
              const fName = f.field_name || f.name;
              if (f.id) fieldIdToNameMap[f.id] = fName;
              if (f.field_label || f.label) fieldLabelToNameMap[f.field_label || f.label] = fName;
            });
          }

          data.field_values.forEach(fv => {
            const rawKey = fv.field_name || fv.field_label;
            const val = fv.value;
            if (!rawKey || val === undefined || val === null) return;

            const lowerKey = String(rawKey).trim().toLowerCase();
            const lowerLabel = fv.field_label ? String(fv.field_label).trim().toLowerCase() : '';
            const normKey = keyAliasMap[lowerKey] || keyAliasMap[lowerLabel] || lowerKey;

            if (['district', 'state', 'pincode', 'aadhaar_no', 'user_name', 'user_phone', 'user_email', 'address', 'dob', 'gender'].includes(normKey)) {
              restoredApplicantInfo[normKey] = val;
            }

            // Store under primary field name/label
            const primaryKey = fv.field_name || fv.field_label || rawKey;
            restoredFields[primaryKey] = val;
          });

          if (Object.keys(restoredApplicantInfo).length > 0) {
            setApplicantInfo(prev => ({ ...prev, ...restoredApplicantInfo }));
          }

          if (Object.keys(restoredFields).length > 0) {
            setFieldValues(prev => ({ ...prev, ...restoredFields }));
          }
        }

        // 4. Restore Uploaded Draft Documents
        if (Array.isArray(data.documents) && data.documents.length > 0) {
          const restoredDocs = {};
          const serviceDocNames = service && Array.isArray(service.documents) 
            ? service.documents.map(d => d.document_name || d.name) 
            : [];

          data.documents.forEach(doc => {
            const rawName = doc.document_name;
            if (!rawName) return;

            // Normalize match with service document name list if available
            const matchedName = serviceDocNames.find(sdName => {
              const normSd = sdName.toLowerCase().replace(/[^a-z0-9]+/g, '');
              const normRaw = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '');
              return normSd === normRaw || normSd.includes(normRaw) || normRaw.includes(normSd);
            }) || rawName;

            restoredDocs[matchedName] = {
              name: doc.original_filename || doc.document_name || 'Uploaded Document',
              size: doc.file_size || 0,
              url: doc.file_path,
              isExisting: true
            };
          });

          if (Object.keys(restoredDocs).length > 0) {
            setFiles(prev => ({ ...prev, ...restoredDocs }));
          }
        }
      } catch (err) {
        console.error('Error restoring draft application:', err);
      }
    };

    loadDraftData();
  }, [draftIdParam, service]);

  const fetchService = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/services/${serviceParam}`);
      if (res.ok) {
        const data = await res.json();

        // Fallback to catalog definition if API fields or documents are empty
        const fallbackLookupKey = data.slug || serviceParam;
        const fallbackDef = getServiceDefinition(fallbackLookupKey, lang);
        let rawFields = Array.isArray(data.fields) ? data.fields : [];
        if (rawFields.length === 0) {
          if (fallbackDef && fallbackDef.fields && fallbackDef.fields.length > 0) {
            rawFields = fallbackDef.fields;
          }
        } else {
          // Fill in missing select/radio options from catalog definition or default option map
          rawFields = rawFields.map(f => {
            if (!f) return f;
            const fType = String(f.field_type || f.type || '').toLowerCase();
            if (fType === 'select' || fType === 'dropdown' || fType === 'radio' || fType === 'multiple choice' || fType === 'multiple_choice') {
              const existingOpts = parseOptions(f.options_json || f.options || f.field_options);
              if (existingOpts.length === 0) {
                const fKey = String(f.field_name || f.name || '').toLowerCase().trim();
                const catalogMatch = fallbackDef?.fields?.find(
                  cf => String(cf.field_name || cf.name || '').toLowerCase().trim() === fKey
                );
                const catalogOpts = catalogMatch ? parseOptions(catalogMatch.options_json || catalogMatch.options || catalogMatch.field_options) : [];
                const resolvedOpts = catalogOpts.length > 0 ? catalogOpts : getDefaultFieldOptions(f, fallbackLookupKey);
                if (resolvedOpts.length > 0) {
                  return { ...f, options: resolvedOpts, options_json: resolvedOpts };
                }
              }
            }
            return f;
          });
        }
        // Use Admin-configured documents if present; otherwise fall back to catalog or standard proof documents
        const apiDocs = Array.isArray(data.documents) ? data.documents : [];
        if (apiDocs.length > 0) {
          data.documents = apiDocs;
        } else if (fallbackDef && Array.isArray(fallbackDef.documents) && fallbackDef.documents.length > 0) {
          data.documents = fallbackDef.documents;
        } else if (!String(fallbackLookupKey).includes('status-check')) {
          data.documents = [
            { document_name: 'Applicant Passport Photo', description: 'Image (JPG, PNG)', is_required: 1 },
            { document_name: 'Applicant Signature', description: 'Image (JPG, PNG)', is_required: 1 },
            { document_name: 'Aadhaar Card Copy', description: 'PDF or Image', is_required: 1 },
            { document_name: 'Supporting Document', description: 'PDF Only (.pdf)', is_required: 1 }
          ];
        } else {
          data.documents = [];
        }

        // Deduplicate dynamic fields from API so each field key is strictly unique
        const seenFieldMap = new Set();
        const deduplicatedFields = rawFields.filter(f => {
          if (!f) return false;
          const k = String(f.field_name || f.name || f.field_label || f.label || '').trim().toLowerCase();
          if (!k || seenFieldMap.has(k)) return false;
          seenFieldMap.add(k);
          return true;
        });
        data.fields = deduplicatedFields;

        setService(getLocalizedService(data, lang));

        // Pre-fill initial dynamic field values (skipping fields collected in primary card)
        const initialFields = {};
        deduplicatedFields.forEach(f => {
          const key = f.field_name || f.name;
          const normKey = String(key || '').trim().toLowerCase();
          if (!PRIMARY_APPLICANT_KEYS.has(normKey)) {
            initialFields[key] = f.default_value || '';
          }
        });
        setFieldValues(prev => ({ ...initialFields, ...prev }));
      } else {
        // Fallback service definition
        const fallback = getServiceDefinition(serviceParam, lang);
        if (fallback && (!Array.isArray(fallback.documents) || fallback.documents.length === 0) && !String(serviceParam).includes('status-check')) {
          fallback.documents = [
            { document_name: 'Applicant Passport Photo', description: 'Image (JPG, PNG)', is_required: 1 },
            { document_name: 'Applicant Signature', description: 'Image (JPG, PNG)', is_required: 1 },
            { document_name: 'Aadhaar Card Copy', description: 'PDF or Image', is_required: 1 },
            { document_name: 'Supporting Document', description: 'PDF Only (.pdf)', is_required: 1 }
          ];
        }
        if (fallback && fallback.fields) {
          const seenFallbackKeys = new Set();
          fallback.fields = fallback.fields.filter(f => {
            if (!f) return false;
            const k = String(f.field_name || f.name || f.field_label || f.label || '').trim().toLowerCase();
            if (!k || seenFallbackKeys.has(k)) return false;
            seenFallbackKeys.add(k);
            return true;
          });
        }
        setService(fallback);
        const initialFields = {};
        if (fallback && fallback.fields) {
          fallback.fields.forEach(f => {
            const key = f.field_name || f.name;
            const normKey = String(key || '').trim().toLowerCase();
            if (!PRIMARY_APPLICANT_KEYS.has(normKey)) {
              initialFields[key] = f.default_value || '';
            }
          });
        }
        setFieldValues(prev => ({ ...initialFields, ...prev }));
      }

      // Check user session to prefill applicant info if logged in
      const savedUserStr = localStorage.getItem('eseva_saved_user');
      let cachedUserData = user;
      if (!cachedUserData && savedUserStr) {
        try {
          cachedUserData = JSON.parse(savedUserStr);
        } catch (e) {}
      }
      if (cachedUserData) {
        setApplicantInfo(prev => ({
          ...prev,
          user_name: prev.user_name || cachedUserData.name || '',
          user_email: prev.user_email || cachedUserData.email || '',
          user_phone: prev.user_phone || cachedUserData.phone || cachedUserData.mobile || '',
          aadhaar_no: prev.aadhaar_no || cachedUserData.aadhaar_no || '',
          address: prev.address || cachedUserData.address || '',
          district: prev.district || cachedUserData.district || '',
          state: prev.state || cachedUserData.state || 'Tamil Nadu',
          pincode: prev.pincode || cachedUserData.pincode || ''
        }));
      }

      const userTok = localStorage.getItem('eseva_user_token') || localStorage.getItem('token') || localStorage.getItem('eseva_admin_token');
      if (isValidStoredAuthValue(userTok)) {
        try {
          const meRes = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${userTok}` }
          });
          if (meRes.ok) {
            const userData = await meRes.json();
            setApplicantInfo(prev => ({
              ...prev,
              user_name: prev.user_name || userData.name || '',
              user_email: prev.user_email || userData.email || '',
              user_phone: prev.user_phone || userData.phone || userData.mobile || '',
              aadhaar_no: prev.aadhaar_no || userData.aadhaar_no || '',
              address: prev.address || userData.address || '',
              district: prev.district || userData.district || '',
              state: prev.state || userData.state || 'Tamil Nadu',
              pincode: prev.pincode || userData.pincode || ''
            }));
          }
        } catch (e) {}
      }
    } catch (err) {
      const fallback = getServiceDefinition(serviceParam);
      if (fallback) {
        setService(fallback);
        const initialFields = {};
        if (fallback.fields) {
          fallback.fields.forEach(f => {
            const key = f.field_name || f.name;
            initialFields[key] = f.default_value || '';
          });
        }
        setFieldValues(prev => ({ ...initialFields, ...prev }));
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApplicantChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;

    if (name === 'user_phone') {
      value = sanitizePhone(value);
    } else if (name === 'aadhaar_no') {
      value = formatAadhaar(value);
    } else if (name === 'pincode') {
      value = sanitizePincode(value);
    }

    setApplicantInfo(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleInputChange = (fieldName, rawVal, fieldDef = {}) => {
    let val = rawVal;
    if (typeof val === 'string') {
      const constraints = getFieldConstraints(fieldDef.name || fieldDef.field_name ? fieldDef : { field_name: fieldName });
      if (constraints.format) {
        val = constraints.format(val);
      }
    }
    setFieldValues(prev => ({ ...prev, [fieldName]: val }));
    if (errors[fieldName]) {
      setErrors(prev => ({ ...prev, [fieldName]: null }));
    }
  };

  const handleFileChange = (docName, file) => {
    setFiles(prev => ({ ...prev, [docName]: file }));
    if (errors[`doc_${docName}`]) {
      setErrors(prev => ({ ...prev, [`doc_${docName}`]: null }));
    }
  };

  const processSelectedFile = async (dName, selectedFile, maxLimitMB = 20) => {
    if (!selectedFile) return;

    setOptimizingDocs(prev => ({ ...prev, [dName]: true }));
    setErrors(prev => ({ ...prev, [`doc_${dName}`]: null }));

    try {
      const result = await optimizeAndValidateDocument(selectedFile, {
        lang,
        maxDimension: 1920,
        quality: 0.85,
        pdfMaxMB: 20
      });

      if (!result.success) {
        setErrors(prev => ({ ...prev, [`doc_${dName}`]: result.error }));
      } else {
        const processedFile = result.file;
        if (result.previewUrl) {
          processedFile._previewUrl = result.previewUrl;
        }
        handleFileChange(dName, processedFile);
      }
    } catch (err) {
      console.error('File optimization error:', err);
      setErrors(prev => ({
        ...prev,
        [`doc_${dName}`]: lang === 'ta'
          ? 'கோப்பை செயலாக்குவதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.'
          : 'Failed to process file. Please try again.'
      }));
    } finally {
      setOptimizingDocs(prev => ({ ...prev, [dName]: false }));
    }
  };

  // Dynamic Conditional Field Visibility Evaluation
  const isFieldVisible = (field) => {
    if (!field.depends_on_field) return true;
    const parentVal = fieldValues[field.depends_on_field];
    if (!parentVal) return false;
    if (field.depends_on_value) {
      return String(parentVal).toLowerCase() === String(field.depends_on_value).toLowerCase();
    }
    return true;
  };

  // Determine whether Aadhaar is strictly mandatory for current service
  const isAadhaarRequired = React.useMemo(() => {
    if (!service) return false;

    // 1. Explicitly required Aadhaar field in service definition
    const hasRequiredAadhaarField = (service.fields || []).some(f => {
      if (!f) return false;
      const name = String(f.field_name || f.name || '').toLowerCase().trim();
      const label = String(f.field_label || f.label || '').toLowerCase().trim();
      const isAadhaar = name.includes('aadhaar') || name.includes('aadhar') || label.includes('aadhaar') || label.includes('aadhar');
      const isReq = isFieldRequired(f);
      return isAadhaar && isReq;
    });
    if (hasRequiredAadhaarField) return true;

    // 2. Aadhaar category update/link/correction services (excluding new enrollment assistance)
    const catSlug = service.category_slug || '';
    const catName = (service.category_name || '').toLowerCase();
    const slug = (service.slug || '').toLowerCase();
    const name = (service.name || '').toLowerCase();

    const isAadhaarCategory = catSlug === 'aadhaar-services' || catName.includes('aadhaar') || service.category_id === 1;
    const isNewEnrollment = slug.includes('enrollment') || name.includes('enrollment');

    if (isAadhaarCategory && !isNewEnrollment) {
      return true;
    }

    return false;
  }, [service]);

  // Determine whether current service already defines a custom address field
  const hasCustomAddressField = React.useMemo(() => {
    if (!service || !Array.isArray(service.fields)) return false;
    return service.fields.some(f => {
      if (!f) return false;
      const k = String(f.field_name || f.field_label || f.name || f.label || '').toLowerCase();
      return k.includes('address') || k.includes('street') || k.includes('door') || k.includes('village');
    });
  }, [service]);

  // Step 1 Validation (Applicant Details + Custom Fields)
  const validateStep1 = () => {
    const errs = {};
    if (!applicantInfo.user_name.trim()) {
      errs.user_name = lang === 'ta' ? 'உங்கள் முழுப் பெயரை உள்ளிடவும்.' : 'Please enter your full name.';
    }

    // Mobile Phone Validation (Strictly 10 digits)
    const cleanPhone = (applicantInfo.user_phone || '').replace(/\D/g, '');
    if (!cleanPhone) {
      errs.user_phone = lang === 'ta' ? 'உங்கள் மொபைல் எண்ணை உள்ளிடவும்.' : 'Please enter your mobile number.';
    } else if (cleanPhone.length !== 10) {
      errs.user_phone = lang === 'ta' ? 'மொபைல் எண் சரியாக 10 இலக்கங்களாக இருக்க வேண்டும்.' : 'Mobile number must be exactly 10 digits.';
    }

    // Email Validation
    if (!applicantInfo.user_email.trim()) {
      errs.user_email = lang === 'ta' ? 'உங்கள் மின்னஞ்சல் முகவரியை உள்ளிடவும்.' : 'Please enter your email address.';
    } else if (!/\S+@\S+\.\S+/.test(applicantInfo.user_email.trim())) {
      errs.user_email = lang === 'ta' ? 'செல்லுபடியாகும் மின்னஞ்சல் முகவரியை உள்ளிடவும்.' : 'Please enter a valid email address.';
    }

    // Aadhaar Validation (Required only when service demands Aadhaar)
    const rawAadhaar = cleanAadhaar(applicantInfo.aadhaar_no);
    if (isAadhaarRequired) {
      if (!rawAadhaar) {
        errs.aadhaar_no = lang === 'ta' ? 'உங்கள் 12-இலக்க ஆதார் எண்ணை உள்ளிடவும்.' : 'Please enter your 12-digit Aadhaar number.';
      } else if (rawAadhaar.length !== 12) {
        errs.aadhaar_no = lang === 'ta' ? 'ஆதார் எண் சரியாக 12 இலக்கங்களாக இருக்க வேண்டும்.' : 'Aadhaar number must be exactly 12 digits.';
      }
    } else if (rawAadhaar && rawAadhaar.length !== 12) {
      // Optional Aadhaar: validate only if user entered a value
      errs.aadhaar_no = lang === 'ta' ? 'ஆதார் எண் சரியாக 12 இலக்கங்களாக இருக்க வேண்டும்.' : 'Aadhaar number must be exactly 12 digits.';
    }

    // Pincode Validation (Strictly 6 digits if provided)
    if (applicantInfo.pincode && sanitizePincode(applicantInfo.pincode).length !== 6) {
      errs.pincode = lang === 'ta' ? 'செல்லுபடியாகும் 6-இலக்க அஞ்சல் குறியீட்டை உள்ளிடவும்.' : 'Please enter a valid 6-digit pincode.';
    }

    // Dynamic Custom Service Fields Validation (deduplicated, skipping primary applicant inputs)
    if (service && service.fields) {
      const validatedKeys = new Set();
      service.fields.forEach(f => {
        if (!f) return;
        const key = f.field_name || f.name;
        const rawLabel = f.field_label || f.label || key;
        const normKey = String(key || rawLabel).trim().toLowerCase();

        // Skip primary applicant fields (validated above)
        if (PRIMARY_APPLICANT_KEYS.has(normKey) || (key && PRIMARY_APPLICANT_KEYS.has(String(key).trim().toLowerCase()))) {
          return;
        }

        // Avoid validating duplicate keys multiple times
        if (validatedKeys.has(normKey)) return;
        validatedKeys.add(normKey);

        if (isFieldVisible(f)) {
          const val = fieldValues[key];
          const fLabel = f.field_label || f.label || key;
          const localizedLabel = getLocalizedFieldLabel(fLabel, lang);
          const isRequired = isFieldRequired(f);
          const constraints = getFieldConstraints(f);

          if (isRequired && (!val || String(val).trim() === '')) {
            errs[key] = lang === 'ta' ? `${localizedLabel} உள்ளிடவும்.` : `Please enter ${localizedLabel}.`;
          } else if (val && String(val).trim() !== '' && constraints.validate) {
            if (!constraints.validate(val)) {
              errs[key] = constraints.errorMsg
                ? (lang === 'ta' ? constraints.errorMsg.ta : constraints.errorMsg.en)
                : (lang === 'ta' ? `${localizedLabel} சரியான வடிவத்தில் இல்லை.` : `${localizedLabel} is invalid.`);
            }
          }
        }
      });
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Step 2 Validation (Documents)
  const validateStep2 = () => {
    const errs = {};
    if (service && service.documents) {
      service.documents.forEach(doc => {
        if (isDocMandatory(doc)) {
          const docName = doc.document_name || doc.name;
          if (!files[docName]) {
            errs[`doc_${docName}`] = lang === 'ta' ? `${docName} பதிவேற்றவும்.` : `Please upload ${docName}.`;
          }
        }
      });
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNextStep = () => {
    if (currentStep === 1) {
      if (validateStep1()) changeStep(2);
    } else if (currentStep === 2) {
      if (validateStep2()) changeStep(3);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      changeStep(currentStep - 1);
    }
  };

  // Save Draft Handler
  const handleSaveDraft = async () => {
    try {
      setSavingDraft(true);
      setDraftSavedMessage(null);

      const activeServiceId = service?.id || serviceParam;
      if (!activeServiceId) {
        throw new Error(lang === 'ta' ? 'சேவை அடையாள எண் கிடைக்கவில்லை' : 'Service identifier not found');
      }

      const formData = new FormData();
      if (draftId) formData.append('application_id', draftId);
      formData.append('service_id', activeServiceId);
      formData.append('user_name', applicantInfo.user_name || '');
      formData.append('user_email', applicantInfo.user_email || '');
      formData.append('user_phone', applicantInfo.user_phone || '');
      formData.append('current_step', currentStep || 1);

      const combinedDraftValues = {
        ...applicantInfo,
        ...fieldValues,
        full_name: applicantInfo.user_name || fieldValues.full_name || '',
        applicant_name: applicantInfo.user_name || fieldValues.applicant_name || '',
        user_name: applicantInfo.user_name || fieldValues.user_name || '',
        mobile_number: applicantInfo.user_phone || fieldValues.mobile_number || '',
        user_phone: applicantInfo.user_phone || fieldValues.user_phone || '',
        phone_number: applicantInfo.user_phone || fieldValues.phone_number || '',
        email: applicantInfo.user_email || fieldValues.email || '',
        user_email: applicantInfo.user_email || fieldValues.user_email || '',
        aadhaar_number: applicantInfo.aadhaar_no || fieldValues.aadhaar_number || fieldValues.aadhaar_no || '',
        aadhaar_no: applicantInfo.aadhaar_no || fieldValues.aadhaar_no || fieldValues.aadhaar_number || '',
        address: fieldValues.address || fieldValues.delivery_address || fieldValues.residential_address || applicantInfo.address || '',
        district: fieldValues.district || applicantInfo.district || '',
        state: fieldValues.state || applicantInfo.state || 'Tamil Nadu',
        pincode: fieldValues.pincode || applicantInfo.pincode || ''
      };
      formData.append('field_values', JSON.stringify(combinedDraftValues));

      // Attach file uploads to draft if any
      const docMetadataMap = {};
      Object.entries(files).forEach(([docName, fileObj]) => {
        if (fileObj && fileObj instanceof File) {
          const safeKey = `doc_${docName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
          formData.append(safeKey, fileObj);
          docMetadataMap[safeKey] = docName;
        }
      });
      formData.append('doc_metadata', JSON.stringify(docMetadataMap));

      const rawToken = userToken || localStorage.getItem('token') || localStorage.getItem('eseva_user_token');
      const headers = {};
      if (isValidStoredAuthValue(rawToken)) {
        headers.Authorization = `Bearer ${rawToken}`;
      }

      const res = await fetch('/api/applications/draft', {
        method: 'POST',
        headers,
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save draft');

      setDraftId(data.application_id);
      if (data.application_number) {
        setDraftAppNumber(data.application_number);
      }

      if (isCitizenAuthenticated) {
        // Trigger automatic toast popup ("Your application saved in draft")
        addToast(
          lang === 'ta' ? 'உங்கள் விண்ணப்பம் வரைவாகச் சேமிக்கப்பட்டது' : 'Your application saved in draft',
          'success',
          3000
        );

        // Immediately navigate from current form page to My Applications portfolio page
        navigate('/my-applications');
      } else {
        const draftMsg = lang === 'ta'
          ? `உங்கள் விண்ணப்பம் வரைவாகச் சேமிக்கப்பட்டது (${data.application_number}).`
          : `Application saved as draft (Ref: ${data.application_number}).`;
        setDraftSavedMessage(draftMsg);
        setSearchParams(prev => {
          const nextParams = new URLSearchParams(prev);
          nextParams.set('draftId', String(data.application_id));
          nextParams.set('step', String(currentStep || 1));
          return nextParams;
        }, { replace: true });
        addToast(draftMsg, 'success', 4000);
      }
    } catch (err) {
      console.error('Save draft error:', err);
      addToast(err.message || (lang === 'ta' ? 'வரைவாக சேமிப்பதில் தோல்வி' : 'Failed to save draft'), 'error', 3000);
    } finally {
      setSavingDraft(false);
    }
  };

  // Final Submission Handler
  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setSubmitError(null);

      const formData = new FormData();
      if (draftId) formData.append('draft_id', draftId);
      formData.append('service_id', service.id);
      formData.append('user_name', applicantInfo.user_name);
      formData.append('user_email', applicantInfo.user_email);
      formData.append('user_phone', applicantInfo.user_phone);

      const combinedSubmitValues = {
        ...applicantInfo,
        ...fieldValues,
        full_name: applicantInfo.user_name || fieldValues.full_name || '',
        applicant_name: applicantInfo.user_name || fieldValues.applicant_name || '',
        user_name: applicantInfo.user_name || fieldValues.user_name || '',
        mobile_number: applicantInfo.user_phone || fieldValues.mobile_number || '',
        user_phone: applicantInfo.user_phone || fieldValues.user_phone || '',
        phone_number: applicantInfo.user_phone || fieldValues.phone_number || '',
        email: applicantInfo.user_email || fieldValues.email || '',
        user_email: applicantInfo.user_email || fieldValues.user_email || '',
        aadhaar_number: applicantInfo.aadhaar_no || fieldValues.aadhaar_number || fieldValues.aadhaar_no || '',
        aadhaar_no: applicantInfo.aadhaar_no || fieldValues.aadhaar_no || fieldValues.aadhaar_number || '',
        address: fieldValues.address || fieldValues.delivery_address || fieldValues.residential_address || applicantInfo.address || '',
        district: fieldValues.district || applicantInfo.district || '',
        state: fieldValues.state || applicantInfo.state || 'Tamil Nadu',
        pincode: fieldValues.pincode || applicantInfo.pincode || ''
      };
      formData.append('field_values', JSON.stringify(combinedSubmitValues));

      // Attach file uploads
      const docMetadataMap = {};
      Object.entries(files).forEach(([docName, fileObj]) => {
        if (fileObj && fileObj instanceof File) {
          const safeKey = `doc_${docName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
          formData.append(safeKey, fileObj);
          docMetadataMap[safeKey] = docName;
        }
      });
      formData.append('doc_metadata', JSON.stringify(docMetadataMap));

      const rawToken = userToken || localStorage.getItem('token') || localStorage.getItem('eseva_user_token');
      const token = (rawToken && rawToken !== 'null' && rawToken !== 'undefined') ? rawToken : null;
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const isPaidService = Number(service.fee) > 0;
      if (isPaidService) {
        formData.append('payment_pending', 'true');
        formData.append('payment_method', 'PhonePe PG (UPI / Cards)');
      }

      const res = await fetch('/api/applications', {
        method: 'POST',
        headers,
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit application');

      if (isPaidService && data.application_id) {
        // Initiate PhonePe Payment
        const payRes = await fetch('/api/payments/phonepe/initiate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ application_id: data.application_id })
        });

        const payData = await payRes.json();
        if (!payRes.ok || !payData.success) {
          throw new Error(payData.error || 'Failed to initiate PhonePe payment session. Please try again.');
        }

        if (payData.redirectUrl) {
          // Direct browser redirect to PhonePe checkout
          window.location.href = payData.redirectUrl;
          return;
        }
      }

      // If free service, show success receipt step immediately
      setSubmittedApp(data);
      setCurrentStep(5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Application submit error:', err);
      setSubmitError(err.message);
      if (typeof addToast === 'function') {
        addToast(err.message || 'Payment initiation failed. Please check details.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (loading || authLoading || isGuestAllowed) return;
    if (!isCitizenAuthenticated) {
      addToast(
        lang === 'ta'
          ? 'சேவைகளுக்கு விண்ணப்பிக்க தயவுசெய்து முதலில் உள்நுழையவும்!'
          : 'Please log in first to apply for services!',
        'error'
      );
      navigate(`/login?redirect=${encodeURIComponent(`/apply/${serviceParam}`)}`, { replace: true });
    }
  }, [loading, authLoading, isGuestAllowed, isCitizenAuthenticated, serviceParam, lang, navigate, addToast]);

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 px-4 flex items-center justify-center font-sans">
        <div className="bg-white rounded-3xl shadow-sm p-8 text-center max-w-sm w-full space-y-4 border border-slate-200">
          <div className="w-12 h-12 border-4 border-[#061638] border-t-[#155EEF] rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-600 font-bold text-xs">Loading application form engine...</p>
        </div>
      </div>
    );
  }

  // Authentication Guard: Redirecting if unauthenticated (exempts Patta Chitta direct apply)
  if (!isCitizenAuthenticated && !isGuestAllowed) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 px-4 flex items-center justify-center font-sans">
        <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-10 text-center max-w-md w-full space-y-6 border border-slate-200">
          <div className="w-16 h-16 bg-blue-50 text-[#155EEF] rounded-2xl flex items-center justify-center mx-auto border border-blue-200 shadow-xs">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#155EEF] bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
              {lang === 'ta' ? 'உள்நுழைவு தேவை' : 'Authentication Required'}
            </span>
            <h3 className="text-xl font-extrabold text-slate-900">
              {lang === 'ta' ? 'உள்நுழைவு பக்கத்திற்கு மாற்றப்படுகிறது...' : 'Redirecting to Login Page...'}
            </h3>
            <p className="text-slate-600 text-xs leading-relaxed">
              {lang === 'ta'
                ? `"${service?.name || 'இ-சேவை'}" சேவைக்கு விண்ணப்பிக்க உங்கள் பயனர் கணக்கில் உள்நுழைய வேண்டும்.`
                : `You must log in with your citizen user account to apply for "${service?.name || 'this service'}".`}
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              to={`/login?redirect=${encodeURIComponent(`/apply/${serviceParam}`)}`}
              className="w-full py-3.5 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center justify-center space-x-2"
            >
              <User className="w-4 h-4 text-[#08C7E8]" />
              <span>{lang === 'ta' ? 'பயனர் உள்நுழைவு (Login)' : 'Go to Citizen Login'}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 px-4 flex items-center justify-center font-sans">
        <div className="bg-white rounded-3xl shadow-sm p-8 text-center max-w-md w-full space-y-4 border border-slate-200">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h3 className="text-xl font-heading font-extrabold text-slate-900">Service Unavailable</h3>
          <p className="text-slate-600 text-xs">{error || 'This service is currently unavailable or disabled.'}</p>
          <Link to="/services" className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white text-xs font-bold rounded-xl transition-all shadow-xs">
            <ArrowLeft className="w-4 h-4" />
            <span>Browse All Services</span>
          </Link>
        </div>
      </div>
    );
  }

  // Group Dynamic Fields by Section, ensuring strictly SINGLE-INSTANCE fields (no duplicates)
  const groupedFields = {};
  const renderedFieldKeys = new Set();

  if (service && service.fields) {
    service.fields.forEach(f => {
      if (!f) return;
      const rawKey = f.field_name || f.name || '';
      const rawLabel = f.field_label || f.label || rawKey;
      const normKey = String(rawKey || rawLabel).trim().toLowerCase();

      if (!normKey) return;

      // Filter out fields already present in the Primary Applicant Information card above
      if (PRIMARY_APPLICANT_KEYS.has(normKey) || (rawKey && PRIMARY_APPLICANT_KEYS.has(String(rawKey).trim().toLowerCase()))) {
        return;
      }

      // Ensure every dynamic field is strictly single-instance
      if (renderedFieldKeys.has(normKey)) return;
      renderedFieldKeys.add(normKey);

      const secName = f.section || 'Specific Service Information';
      if (!groupedFields[secName]) groupedFields[secName] = [];
      groupedFields[secName].push(f);
    });
  }

  const stepsList = [
    { step: 1, title: lang === 'ta' ? 'விவரங்கள்' : 'Details', sub: lang === 'ta' ? '01 தனிப்பட்ட விவரங்கள்' : '01 Personal & Service Info' },
    { step: 2, title: lang === 'ta' ? 'ஆவணங்கள்' : 'Documents', sub: lang === 'ta' ? '02 ஆவணங்கள் பதிவேற்றம்' : '02 Proof Uploads' },
    { step: 3, title: lang === 'ta' ? 'சரிபார்ப்பு' : 'Review', sub: lang === 'ta' ? '03 சரிபார்ப்பு & சுருக்கம்' : '03 Verification & Summary' },
    { step: 4, title: lang === 'ta' ? 'கட்டணம்' : 'Payment', sub: lang === 'ta' ? '04 சேவை கட்டணம்' : '04 Fee Submission' }
  ];

  return (
    <div className="bg-[#F1F6FF] min-h-screen py-4 sm:py-8 selection:bg-[#155EEF] selection:text-white font-sans overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-5 sm:space-y-8">

        {/* BREADCRUMB */}
        <Breadcrumbs 
          items={[
            { label: lang === 'ta' ? 'இ-சேவைகள்' : 'E-Services', path: '/services' },
            { label: service.name, path: `/service/${service.slug || service.id}` },
            { label: lang === 'ta' ? 'விண்ணப்பிக்குக' : 'Apply', path: currentStep > 1 ? `/apply/${service.slug || service.id}` : null },
            ...(currentStep === 2 ? [{ label: lang === 'ta' ? 'ஆவணங்கள்' : 'Documents' }] : currentStep === 3 ? [{ label: lang === 'ta' ? 'சரிபார்ப்பு' : 'Review' }] : currentStep === 4 ? [{ label: lang === 'ta' ? 'கட்டணம்' : 'Payment' }] : currentStep === 5 ? [{ label: lang === 'ta' ? 'உறுதிப்படுத்தல்' : 'Confirmation' }] : [])
          ]} 
        />

        {/* PAGE HEADING & HEADER BANNER */}
        <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5 sm:space-y-2 w-full md:w-auto">
            <span className="text-[11px] font-extrabold text-[#155EEF] uppercase tracking-widest bg-[#F1F6FF] border border-[#155EEF]/20 px-3 py-0.5 rounded-full inline-block">
              {currentStep === 2 ? (lang === 'ta' ? 'ஆவணங்கள்' : 'DOCUMENTS') : currentStep === 3 ? (lang === 'ta' ? 'சரிபார்ப்பு' : 'REVIEW') : currentStep === 4 ? (lang === 'ta' ? 'கட்டணம்' : 'PAYMENT') : currentStep === 5 ? (lang === 'ta' ? 'உறுதிப்படுத்தல்' : 'CONFIRMATION') : (lang === 'ta' ? 'விண்ணப்பம்' : 'APPLICATION')}
            </span>
            <h1 className="font-heading font-extrabold text-xl sm:text-3xl lg:text-4xl text-[#061638] tracking-tight leading-tight">
              {currentStep === 2 
                ? (lang === 'ta' ? 'தேவையான ஆவணங்களைப் பதிவேற்றவும்' : 'Upload Required Documents')
                : currentStep === 3 
                ? (lang === 'ta' ? `${service.name} விண்ணப்பத்தைச் சரிபார்க்கவும்` : `Review ${service.name} Application`)
                : currentStep === 4 
                ? (lang === 'ta' ? 'சேவைக் கட்டணத்தைச் செலுத்தவும்' : 'Complete Your Payment')
                : currentStep === 5
                ? (lang === 'ta' ? 'விண்ணப்பம் வெற்றிகரமாக சமர்ப்பிக்கப்பட்டது!' : 'Payment & Application Success')
                : (lang === 'ta' ? `${service.name} - விண்ணப்பிக்க` : `Apply for ${service.name}`)}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
              {currentStep === 2 
                ? (lang === 'ta' ? 'உங்கள் விண்ணப்பத்திற்குத் தேவையான தெளிவான மற்றும் செல்லுபடியாகும் ஆவணங்களைப் பதிவேற்றவும்.' : 'Upload clear and valid documents required for your application.')
                : currentStep === 4
                ? (lang === 'ta' ? 'கட்டண சுருக்கத்தைச் சரிபார்த்து பாதுகாப்பாக விண்ணப்பத்தைச் சமர்ப்பிக்கவும்.' : 'Review the payment summary and continue securely to complete your application.')
                : currentStep === 5
                ? (lang === 'ta' ? 'உங்கள் கட்டணம் மற்றும் விண்ணப்பம் வெற்றிகரமாக பதிவு செய்யப்பட்டது.' : 'Your payment has been logged and application submitted successfully.')
                : (lang === 'ta' ? 'விரைவான ஆன்லைன் சரிபார்ப்பு மற்றும் செயலாக்கத்திற்குத் தேவையான விவரங்களைச் சமர்ப்பிக்கவும்.' : 'Submit your required personal details and proof documents for fast online verification and processing.')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
            {(service.category_slug === 'pan-services' || service.slug?.toLowerCase().includes('pan')) && (
              <div className="hidden sm:flex w-24 h-14 rounded-2xl bg-white border border-slate-200/90 p-1.5 items-center justify-center shrink-0 shadow-xs">
                <img src="/pan_card.png" alt="PAN Card" className="w-full h-full object-contain drop-shadow-xs" />
              </div>
            )}

            <div className="bg-[#F1F6FF] border border-[#155EEF]/20 rounded-2xl px-4 py-2.5 text-left sm:text-right min-w-[110px] flex-1 sm:flex-initial">
              <div className="text-[10px] font-extrabold text-[#64748B] uppercase tracking-wider">{lang === 'ta' ? 'சேவை கட்டணம்' : 'Service Fee'}</div>
              <div className="text-xl sm:text-2xl font-black text-[#155EEF]">
                {service.fee === 0 ? (lang === 'ta' ? 'இலவசம்' : 'FREE') : `₹${service.fee}`}
              </div>
            </div>

            {currentStep < 4 && (
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={savingDraft}
                className="px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[#F1F6FF] hover:bg-[#155EEF] text-[#061638] hover:text-white font-bold text-xs rounded-xl border border-[#155EEF]/20 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                title="Save application progress as draft"
              >
                <Save className="w-4 h-4 text-[#155EEF]" />
                <span>{savingDraft ? t.savingDraftText : t.saveDraftBtn}</span>
              </button>
            )}

            <Link
              to="/dashboard"
              className="px-3.5 py-2.5 sm:px-4 bg-[#061638] hover:bg-[#155EEF] text-white font-extrabold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#08C7E8]" />
              <span>{lang === 'ta' ? 'டாஷ்போர்டு' : 'Back to Dashboard'}</span>
            </Link>
          </div>
        </div>

        {/* DRAFT SAVED NOTIFICATION TOAST */}
        {draftSavedMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{draftSavedMessage}</span>
            </div>
            {isCitizenAuthenticated ? (
              <Link to="/my-applications" className="text-xs font-extrabold underline hover:text-emerald-900">
                {lang === 'ta' ? 'வரைவுகளைப் பார்க்க' : 'View Drafts'}
              </Link>
            ) : (
              <Link
                to={draftAppNumber ? `/track?appId=${encodeURIComponent(draftAppNumber)}` : '/track'}
                className="text-xs font-extrabold underline hover:text-emerald-900"
              >
                {lang === 'ta' ? 'விண்ணப்பத்தைக் கண்காணிக்க' : 'Track Draft'}
              </Link>
            )}
          </div>
        )}

        {submitError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="font-semibold">{submitError}</span>
          </div>
        )}

        {/* 4-STEP PROGRESS INDICATOR STEPPER */}
        {currentStep < 4 && (
          <div className="bg-white p-3.5 sm:p-6 rounded-3xl border border-slate-200/90 shadow-sm">
            <div className="grid grid-cols-4 gap-1.5 sm:gap-4 relative">
              {stepsList.map((st) => {
                const isActive = currentStep === st.step;
                const isDone = currentStep > st.step;
                return (
                  <div key={st.step} className="flex flex-col items-center text-center relative z-10">
                    <div className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl font-black text-[11px] sm:text-sm flex items-center justify-center transition-all ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isActive
                        ? 'bg-gradient-to-br from-[#061638] to-[#155EEF] text-white shadow-md ring-4 ring-[#155EEF]/20'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}>
                      {isDone ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : `0${st.step}`}
                    </div>
                    <div className="mt-1.5 sm:mt-2 space-y-0.5">
                      <div className={`text-[10px] sm:text-xs font-bold leading-tight ${isActive ? 'text-[#155EEF]' : isDone ? 'text-[#061638]' : 'text-slate-400'}`}>
                        {st.title}
                      </div>
                      <div className="text-[11px] text-slate-400 hidden sm:block font-medium">{st.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MAIN APPLICATION TWO-COLUMN LAYOUT (STEPS 1 TO 4) */}
        {currentStep < 5 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            
            {/* LEFT / MAIN AREA (2 COLS) */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* STEP 01: APPLICANT DETAILS & CUSTOM FIELDS */}
              {currentStep === 1 && (
                <div 
                  style={{ backgroundColor: siteSettings.service_card_bg || undefined }}
                  className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/90 shadow-sm space-y-6"
                >
                  {/* TOP GRADIENT SERVICE BANNER */}
                  <div className="rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-[#155EEF] px-4 py-3.5 sm:px-5 sm:py-4 text-white shadow-md flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                        <FolderPlus className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </div>
                      <h3 className="font-heading font-black text-xs sm:text-base uppercase tracking-wide leading-snug">
                        {service.name}
                      </h3>
                    </div>
                    <div className="px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-white/20 backdrop-blur-xs border border-white/25 text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0">
                      {lang === 'ta' ? 'கட்டணம்:' : 'Fee:'} {service.fee === 0 ? (lang === 'ta' ? 'இலவசம்' : 'FREE') : `₹${Number(service.fee || 0).toFixed(2)}`}
                    </div>
                  </div>

                  {/* SECTION 1: APPLICANT DETAILS HEADER */}
                  <div className="flex items-center justify-between border-b pb-3.5 border-slate-100">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white text-sm font-black flex items-center justify-center shadow-xs shrink-0">
                        1
                      </span>
                      <h3 className="font-heading font-black text-base sm:text-lg text-[#061638]">
                        {t.applicantInformation || (lang === 'ta' ? 'விண்ணப்பதாரர் விவரங்கள்' : 'Applicant Details')}
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-500 font-bold">* {t.requiredFieldsNotice}</span>
                  </div>

                  {/* PRIMARY APPLICANT CONTACT & IDENTIFICATION */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-[#101D3A] mb-1.5">
                        {t.fullName || t.fullNameLabel || (lang === 'ta' ? 'விண்ணப்பதாரர் முழுப் பெயர்' : 'Full Name of Applicant')} <span className="text-rose-500">*</span>
                      </label>
                      <div className={`flex items-center bg-white border ${errors.user_name ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15'} rounded-2xl overflow-hidden shadow-2xs transition-all`}>
                        <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                          <User className="w-4.5 h-4.5" />
                        </div>
                        <input
                          type="text"
                          name="user_name"
                          placeholder={lang === 'ta' ? 'விண்ணப்பதாரர் முழுப் பெயரை உள்ளிடவும்' : 'Enter Applicant Full Name'}
                          value={applicantInfo.user_name}
                          onChange={handleApplicantChange}
                          className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] placeholder-slate-400 focus:outline-none"
                        />
                      </div>
                      {errors.user_name && <p className="text-[11px] sm:text-xs text-rose-600 font-bold mt-1">{errors.user_name}</p>}
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-[#101D3A] mb-1.5">
                        {t.mobileNumber || t.mobileLabel || (lang === 'ta' ? 'கைபேசி / மொபைல் எண்' : 'Linked Mobile Number')} <span className="text-rose-500">*</span>
                      </label>
                      <div className={`flex items-center bg-white border ${errors.user_phone ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15'} rounded-2xl overflow-hidden shadow-2xs transition-all`}>
                        <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                          <Smartphone className="w-4.5 h-4.5" />
                        </div>
                        <input
                          type="tel"
                          name="user_phone"
                          placeholder={lang === 'ta' ? '10 இலக்க மொபைல் எண்' : 'Enter 10-Digit Mobile Number'}
                          maxLength={10}
                          inputMode="numeric"
                          value={applicantInfo.user_phone}
                          onChange={handleApplicantChange}
                          className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] placeholder-slate-400 focus:outline-none"
                        />
                      </div>
                      {errors.user_phone && <p className="text-[11px] sm:text-xs text-rose-600 font-bold mt-1">{errors.user_phone}</p>}
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-[#101D3A] mb-1.5">
                        {t.emailAddress || t.emailLabel || (lang === 'ta' ? 'மின்னஞ்சல் முகவரி' : 'Email Address')} <span className="text-rose-500">*</span>
                      </label>
                      <div className={`flex items-center bg-white border ${errors.user_email ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15'} rounded-2xl overflow-hidden shadow-2xs transition-all`}>
                        <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                          <Mail className="w-4.5 h-4.5" />
                        </div>
                        <input
                          type="email"
                          name="user_email"
                          placeholder="e.g. karthik@example.com"
                          value={applicantInfo.user_email}
                          onChange={handleApplicantChange}
                          className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] placeholder-slate-400 focus:outline-none"
                        />
                      </div>
                      {errors.user_email && <p className="text-[11px] sm:text-xs text-rose-600 font-bold mt-1">{errors.user_email}</p>}
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-[#101D3A] mb-1.5">
                        {lang === 'ta' ? 'ஆதார் எண்' : 'Aadhaar Number'}{' '}
                        {isAadhaarRequired ? (
                          <span className="text-rose-500">*</span>
                        ) : (
                          <span className="text-slate-500 font-medium text-xs">({lang === 'ta' ? 'விருப்பத்தேர்வு' : 'Optional'})</span>
                        )}
                      </label>
                      <div className={`flex items-center bg-white border ${errors.aadhaar_no ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15'} rounded-2xl overflow-hidden shadow-2xs transition-all`}>
                        <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                          <Fingerprint className="w-4.5 h-4.5" />
                        </div>
                        <input
                          type="text"
                          name="aadhaar_no"
                          placeholder={isAadhaarRequired ? (lang === 'ta' ? '12 இலக்க ஆதார் எண்' : 'Enter 12-Digit Aadhaar Number') : (lang === 'ta' ? '12 இலக்க ஆதார் எண் (தேவைப்பட்டால்)' : 'Enter 12-Digit Aadhaar Number (Optional)')}
                          maxLength={14}
                          inputMode="numeric"
                          value={applicantInfo.aadhaar_no}
                          onChange={handleApplicantChange}
                          className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] placeholder-slate-400 focus:outline-none"
                        />
                      </div>
                      {errors.aadhaar_no && <p className="text-[11px] sm:text-xs text-rose-600 font-bold mt-1">{errors.aadhaar_no}</p>}
                    </div>

                    {/* APPLICANT RESIDENTIAL ADDRESS (FALLBACK WHEN SERVICE HAS NO SPECIFIC ADDRESS FIELD) */}
                    {!hasCustomAddressField && (
                      <div className="sm:col-span-2 pt-1">
                        <label className="block text-xs sm:text-sm font-extrabold text-[#101D3A] mb-1.5">
                          {lang === 'ta' ? 'விண்ணப்பதாரர் முகவரி' : 'Applicant Residential Address'}{' '}
                          <span className="text-slate-500 font-medium text-xs">({lang === 'ta' ? 'விருப்பத்தேர்வு' : 'Optional'})</span>
                        </label>
                        <div className="flex items-center bg-white border border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15 rounded-2xl overflow-hidden shadow-2xs transition-all">
                          <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                            <MapPin className="w-4.5 h-4.5" />
                          </div>
                          <input
                            type="text"
                            name="address"
                            placeholder={lang === 'ta' ? 'எ.கா. கதவு எண், தெரு பெயர், ஊர், மாவட்டம், அஞ்சல் குறியீடு' : 'Enter Door No, Street Name, City/Town, District, Pincode'}
                            value={applicantInfo.address}
                            onChange={handleApplicantChange}
                            className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] placeholder-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* DYNAMIC SERVICE SPECIFIC FIELDS */}
                  {Object.keys(groupedFields).length > 0 && (
                    <div className="pt-4 border-t border-slate-100 space-y-6">
                      {Object.entries(groupedFields).map(([secTitle, secFields], sIdx) => {
                        const localizedSecTitle = getLocalizedSectionTitle(secTitle, lang);
                        const hasPinOrAddress = secFields.some(sf => {
                          const sk = String(sf.field_name || sf.name || '').toLowerCase();
                          return sk.includes('pin') || sk.includes('address');
                        });
                        return (
                          <div 
                            key={sIdx} 
                            style={{
                              backgroundColor: siteSettings.service_form_bg || undefined,
                              borderColor: siteSettings.service_form_border || undefined
                            }}
                            className="space-y-4 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white text-sm font-black flex items-center justify-center shadow-xs shrink-0">
                                {sIdx + 2}
                              </span>
                              <h5 
                                style={{ color: siteSettings.service_form_title_color || undefined }}
                                className="text-base sm:text-lg font-black text-[#061638]"
                              >
                                {localizedSecTitle}
                              </h5>
                            </div>

                            {hasPinOrAddress && (
                              <div className="bg-[#EFF6FF] border border-blue-100 rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#155EEF] flex items-center gap-2">
                                <Sparkles className="w-4 h-4 shrink-0" />
                                <span>
                                  {lang === 'ta'
                                    ? 'சரியான 6 இலக்க அஞ்சல் குறியீடு மற்றும் முகவரி விவரங்களை உள்ளிடவும்'
                                    : 'Enter accurate address, District, Taluk & 6-digit PIN Code details'}
                                </span>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {secFields.filter(isFieldVisible).map((f, fIdx) => {
                                const key = f.field_name || f.name;
                                const fType = (f.field_type || f.type || 'text').toLowerCase();
                                const rawLabel = f.field_label || f.label || key;
                                const fLabel = getLocalizedFieldLabel(rawLabel, lang);
                                const hasErr = errors[key];
                                const isTextArea = fType === 'textarea';
                                const isSelect = fType === 'select' || fType === 'dropdown';
                                const isRadio = fType === 'radio' || fType === 'multiple choice' || fType === 'multiple_choice';
                                const isCheckbox = fType === 'checkbox' || fType === 'checkboxes';
                                const rawParsedOpts = parseOptions(f.options_json || f.options || f.field_options);
                                const optionsList = (isSelect || isRadio) && rawParsedOpts.length === 0
                                  ? getDefaultFieldOptions(f, service?.slug || serviceParam)
                                  : rawParsedOpts;
                                const placeholderText = getLocalizedPlaceholder(f.placeholder, rawLabel, lang);
                                const FieldIcon = getFieldIcon(key, fType);

                                return (
                                  <div key={fIdx} className={isTextArea ? 'sm:col-span-2' : ''}>
                                    <label className="block text-xs sm:text-sm font-extrabold text-[#101D3A] mb-1.5">
                                      {fLabel}{' '}
                                      {isFieldRequired(f) ? (
                                        <span className="text-rose-500 font-bold">*</span>
                                      ) : (
                                        <span className="text-slate-500 font-medium ml-1 text-xs">
                                          ({lang === 'ta' ? 'விருப்பத்தேர்வு' : 'Optional'})
                                        </span>
                                      )}
                                    </label>

                                    {isSelect ? (
                                      <div className={`flex items-center bg-white border ${hasErr ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15'} rounded-2xl overflow-hidden shadow-2xs transition-all`}>
                                        <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                                          <FieldIcon className="w-4.5 h-4.5" />
                                        </div>
                                        <select
                                          value={fieldValues[key] || ''}
                                          onChange={e => handleInputChange(key, e.target.value)}
                                          className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] focus:outline-none cursor-pointer"
                                        >
                                          <option value="">
                                            {lang === 'ta' ? `-- ${fLabel} தேர்ந்தெடுக்கவும் --` : `-- Select ${fLabel} --`}
                                          </option>
                                          {optionsList.map((opt, oIdx) => {
                                            const optVal = typeof opt === 'object' && opt !== null ? (opt.value ?? opt.label ?? '') : opt;
                                            const optLabel = typeof opt === 'object' && opt !== null ? (opt.label ?? opt.value ?? '') : opt;
                                            return (
                                              <option key={oIdx} value={optVal}>
                                                {getLocalizedOption(optLabel, lang)}
                                              </option>
                                            );
                                          })}
                                        </select>
                                      </div>
                                    ) : isRadio ? (
                                      <div className="flex flex-wrap gap-2.5 py-1">
                                        {optionsList.map((opt, oIdx) => {
                                          const optVal = typeof opt === 'object' && opt !== null ? (opt.value ?? opt.label ?? '') : opt;
                                          const optLabel = typeof opt === 'object' && opt !== null ? (opt.label ?? opt.value ?? '') : opt;
                                          return (
                                            <label key={oIdx} className="inline-flex items-center space-x-2 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer bg-white px-3 py-2 rounded-xl border border-slate-200 hover:border-[#155EEF] transition-colors shadow-2xs">
                                              <input
                                                type="radio"
                                                name={key}
                                                value={optVal}
                                                checked={fieldValues[key] === optVal}
                                                onChange={e => handleInputChange(key, e.target.value)}
                                                className="w-4 h-4 text-[#155EEF] focus:ring-[#155EEF]"
                                              />
                                              <span>{getLocalizedOption(optLabel, lang)}</span>
                                            </label>
                                          );
                                        })}
                                      </div>
                                    ) : isCheckbox ? (
                                      <label className="inline-flex items-center space-x-2 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer py-1">
                                        <input
                                          type="checkbox"
                                          checked={!!fieldValues[key]}
                                          onChange={e => handleInputChange(key, e.target.checked)}
                                          className="w-4 h-4 text-[#155EEF] focus:ring-[#155EEF] rounded"
                                        />
                                        <span>{f.helpText || (lang === 'ta' ? 'நான் இந்த அறிவிப்பை ஒப்புக்கொள்கிறேன்' : 'I agree to this declaration')}</span>
                                      </label>
                                    ) : isTextArea ? (
                                      <div className={`flex items-start bg-white border ${hasErr ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15'} rounded-2xl overflow-hidden shadow-2xs transition-all`}>
                                        <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                                          <FieldIcon className="w-4.5 h-4.5" />
                                        </div>
                                        <textarea
                                          rows={3}
                                          placeholder={placeholderText}
                                          value={fieldValues[key] || ''}
                                          onChange={e => handleInputChange(key, e.target.value)}
                                          className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] placeholder-slate-400 focus:outline-none"
                                        />
                                      </div>
                                    ) : (
                                      (() => {
                                        const constraints = getFieldConstraints(f);
                                        return (
                                          <div className={`flex items-center bg-white border ${hasErr ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15'} rounded-2xl overflow-hidden shadow-2xs transition-all`}>
                                            <div className="w-10 h-10 m-1.5 rounded-xl bg-[#EFF6FF] text-[#155EEF] flex items-center justify-center shrink-0">
                                              <FieldIcon className="w-4.5 h-4.5" />
                                            </div>
                                            <input
                                              type={fType === 'date' ? 'date' : 'text'}
                                              placeholder={constraints.placeholder || placeholderText}
                                              maxLength={constraints.maxLength}
                                              inputMode={constraints.inputMode}
                                              style={constraints.style}
                                              value={fieldValues[key] || ''}
                                              onChange={e => handleInputChange(key, e.target.value, f)}
                                              className="w-full px-3 py-2.5 bg-transparent text-xs sm:text-sm font-medium text-[#101D3A] placeholder-slate-400 focus:outline-none"
                                            />
                                          </div>
                                        );
                                      })()
                                    )}

                                    {f.helpText && <p className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium">{f.helpText}</p>}
                                    {hasErr && <p className="text-[11px] sm:text-xs text-rose-600 font-bold mt-1">{hasErr}</p>}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* VERIFY DETAILS TRUST NOTICE */}
                  <div className="bg-[#F1F6FF] border border-blue-200/80 p-4 rounded-2xl flex items-start space-x-3 text-sm text-[#061638] font-medium">
                    <Info className="w-5 h-5 text-[#155EEF] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-[#061638]">{t.verifyNoticeTitle} </span>
                      {t.verifyNoticeText}
                    </div>
                  </div>

                  {/* BOTTOM ACTION AREA */}
                  <div className="pt-6 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      disabled={savingDraft}
                      className="w-full sm:w-auto justify-center px-5 py-3.5 bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-bold text-xs sm:text-sm rounded-xl border border-slate-200/80 flex items-center gap-2 transition-colors"
                    >
                      <Save className="w-4 h-4 text-[#155EEF] shrink-0" />
                      <span>{savingDraft ? t.savingDraftText : t.saveDraftBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="w-full sm:w-auto justify-center px-6 sm:px-7 py-3.5 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] text-white font-extrabold text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 group/btn"
                    >
                      <span>{t.continueToDocuments}</span>
                      <ArrowRight className="w-4 h-4 shrink-0 group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                  </div>

                </div>
              )}

              {/* STEP 02: REQUIRED DOCUMENTS UPLOAD */}
              {currentStep === 2 && (
                <div 
                  style={{ backgroundColor: siteSettings.service_card_bg || undefined }}
                  className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6"
                >
                  
                  {(() => {
                    const allDocs = service.documents || [];
                    const hasMandatory = allDocs.some(d => isDocMandatory(d));
                    const stepHeading = !hasMandatory && allDocs.length > 0
                      ? (lang === 'ta' ? 'படி 02: சான்று ஆவணங்களைப் பதிவேற்றவும் (விருப்பத்தேர்வு)' : 'Step 02: Upload Supporting Documents (Optional)')
                      : t.uploadDocsStepTitle;

                    return (
                      <div className="border-b pb-4 border-slate-100 flex items-center justify-between gap-2">
                        <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#061638] flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-[#155EEF] text-white text-xs font-black flex items-center justify-center shadow-xs shrink-0">
                            2
                          </span>
                          <span>{stepHeading}</span>
                        </h3>
                        <span className="text-[11px] sm:text-xs text-slate-400 font-bold shrink-0">PDF, JPG, PNG ({t.maxFileSizeText})</span>
                      </div>
                    );
                  })()}

                  {/* COMPACT APPLICATION SUMMARY CARD */}
                  <div className="p-5 bg-slate-900 text-white rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm border border-slate-800">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                        <span>{lang === 'ta' ? 'குறிப்பு எண்:' : 'Ref ID:'}</span>
                        <span className="text-[#08C7E8] font-mono">{draftId ? `APP-DRAFT-${draftId.toString().padStart(4, '0')}` : 'APP-REF-2026'}</span>
                      </div>
                      <h4 className="font-extrabold text-sm text-white">{service.name}</h4>
                      <p className="text-xs text-slate-300 font-normal">
                        {lang === 'ta' ? 'விண்ணப்பதாரர்:' : 'Applicant:'} <span className="font-bold text-white">{applicantInfo.user_name || 'Karthik S.'}</span>
                      </p>
                    </div>
                    <div className="bg-slate-800 border border-slate-700 px-3.5 py-1.5 rounded-xl text-right">
                      <div className="text-[10px] text-slate-400 uppercase font-extrabold">{lang === 'ta' ? 'நிலை' : 'Status'}</div>
                      <div className="text-xs font-bold text-[#08C7E8]">{lang === 'ta' ? 'ஆவணங்கள் நிலுவையில் (படி 2/4)' : 'Documents Pending (Step 2 of 4)'}</div>
                    </div>
                  </div>

                  {/* REQUIRED DOCUMENTS GRID */}
                  {service.documents && service.documents.length > 0 ? (
                    <div className="space-y-4">
                      {service.documents.map((doc, idx) => {
                        const docName = doc.document_name || doc.name;
                        const displayDocName = getLocalizedDocName(docName, lang);
                        const currentFile = files[docName];
                        const hasErr = errors[`doc_${docName}`];
                        const isOptimizing = optimizingDocs[docName];
                        const maxMB = doc.max_file_size || 20;

                        const handleFileDrop = (e) => {
                          e.preventDefault();
                          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                            processSelectedFile(docName, e.dataTransfer.files[0], maxMB);
                          }
                        };

                        const previewImgUrl = currentFile?._previewUrl || currentFile?.url;

                        const lowerDoc = (docName || '').toLowerCase();
                        let DocIcon = FileText;
                        let docIconGrad = 'from-[#155EEF] to-[#087BFF]';
                        let formatHint = 'PDF or Image';
                        if (lowerDoc.includes('photo') || lowerDoc.includes('selfie')) {
                          DocIcon = Camera;
                          docIconGrad = 'from-sky-500 to-blue-600';
                          formatHint = 'Image (JPG, PNG)';
                        } else if (lowerDoc.includes('sign')) {
                          DocIcon = PenTool;
                          docIconGrad = 'from-teal-500 to-emerald-600';
                          formatHint = 'Image (JPG, PNG)';
                        } else if (lowerDoc.includes('aadhaar') || lowerDoc.includes('pan') || lowerDoc.includes('id')) {
                          DocIcon = ShieldCheck;
                          docIconGrad = 'from-orange-500 to-amber-500';
                          formatHint = 'PDF or Image';
                        } else if (lowerDoc.includes('pdf') || lowerDoc.includes('support') || lowerDoc.includes('proof')) {
                          DocIcon = FileText;
                          docIconGrad = 'from-[#155EEF] to-[#087BFF]';
                          formatHint = 'PDF Only (.pdf)';
                        }

                        return (
                          <div 
                            key={idx}
                            onDragOver={e => e.preventDefault()}
                            onDrop={handleFileDrop}
                            className={`p-4 sm:p-5 rounded-2xl border-2 border-dashed transition-all ${
                              currentFile 
                                ? 'bg-emerald-50/40 border-emerald-300' 
                                : hasErr 
                                ? 'bg-rose-50/40 border-rose-300' 
                                : 'bg-white border-blue-200 hover:border-[#155EEF]'
                            } space-y-3.5 overflow-hidden shadow-2xs`}
                          >
                            <div className="flex items-center gap-3.5">
                              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${docIconGrad} text-white flex items-center justify-center shadow-sm shrink-0`}>
                                <DocIcon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm sm:text-base font-extrabold text-[#061638] truncate">{displayDocName}</span>
                                </div>
                                <p className="text-xs text-[#64748B] font-medium mt-0.5">
                                  {formatHint} • {isDocMandatory(doc) ? (lang === 'ta' ? 'கட்டாயம்' : 'Required') : (lang === 'ta' ? 'விருப்பத்தேர்வு' : 'Optional')}
                                </p>
                              </div>
                            </div>

                            {isOptimizing ? (
                              <div className="p-3.5 bg-[#F1F6FF] border border-blue-200 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[#155EEF]">
                                <RefreshCw className="w-4 h-4 animate-spin text-[#155EEF]" />
                                <span>{lang === 'ta' ? 'படம் உகப்பாக்கப்படுகிறது...' : 'Compressing & optimizing image...'}</span>
                              </div>
                            ) : !currentFile ? (
                              <div className="flex items-center w-full bg-white border border-slate-200 hover:border-[#155EEF] rounded-xl overflow-hidden shadow-2xs transition-colors">
                                <label className="flex-1 flex items-center cursor-pointer min-w-0 group/up">
                                  <span className="text-xs sm:text-sm font-bold text-[#061638] bg-slate-50 group-hover/up:bg-blue-50 px-4 py-2.5 border-r border-slate-200 shrink-0 transition-colors">
                                    {lang === 'ta' ? 'தேர்வு செய்க' : 'Choose file'}
                                  </span>
                                  <span className="text-xs sm:text-sm text-[#64748B] font-medium px-3.5 py-2.5 truncate">
                                    {lang === 'ta' ? 'கோப்பு தேர்ந்தெடுக்கப்படவில்லை' : 'No file chosen'}
                                  </span>
                                  <input
                                    type="file"
                                    accept={ACCEPTED_INPUT_TYPES}
                                    onClick={e => { e.target.value = null; }}
                                    onChange={e => e.target.files[0] && processSelectedFile(docName, e.target.files[0], maxMB)}
                                    className="hidden"
                                  />
                                </label>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveCameraDoc(docName);
                                    setActiveCameraMaxMB(maxMB);
                                    setCameraModalOpen(true);
                                  }}
                                  title={t.takePhotoBtn || (lang === 'ta' ? 'நேரலை கேமரா' : 'Live Camera')}
                                  className="px-3.5 py-2.5 bg-[#F1F6FF] hover:bg-[#155EEF] text-[#155EEF] hover:text-white border-l border-slate-200 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                                >
                                  <Camera className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="p-3.5 bg-white rounded-2xl border border-emerald-300 shadow-xs space-y-3 overflow-hidden">
                                <div className="flex items-center justify-between gap-2 border-b border-emerald-100 pb-2.5">
                                  <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                                    {previewImgUrl ? (
                                      <img
                                        src={previewImgUrl}
                                        alt="Preview"
                                        className="w-9 h-9 object-cover rounded-lg border border-emerald-200 shrink-0 cursor-pointer shadow-xs"
                                        onClick={() => setPreviewModalDoc({
                                          title: displayDocName,
                                          fileName: currentFile?.name || 'Document',
                                          url: previewImgUrl
                                        })}
                                      />
                                    ) : (
                                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                        <CheckCircle2 className="w-4 h-4" />
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-bold text-slate-800 truncate leading-snug">{currentFile?.name || 'Document'}</div>
                                      <div className="text-[10px] text-emerald-700 font-extrabold flex items-center gap-1 mt-0.5">
                                        <span>{t.uploadedSuccessfully}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-black bg-emerald-100/80 text-emerald-800 px-2 py-0.5 rounded-md shrink-0 font-mono">
                                    {currentFile?.size ? (currentFile.size / (1024 * 1024)).toFixed(2) : '0.50'} MB
                                  </span>
                                </div>

                                {/* ACTION PILL BUTTONS */}
                                <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
                                  {previewImgUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewModalDoc({
                                        title: displayDocName,
                                        fileName: currentFile?.name || 'Document',
                                        url: previewImgUrl
                                      })}
                                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-[11px] rounded-lg border border-slate-200 flex items-center gap-1 transition-colors shrink-0"
                                    >
                                      <Eye className="w-3 h-3 text-slate-600" />
                                      <span>{lang === 'ta' ? 'முன்னோட்டம்' : 'Preview'}</span>
                                    </button>
                                  )}

                                  <label className="px-2.5 py-1 bg-orange-50 hover:bg-orange-100 text-orange-700 font-extrabold text-[11px] rounded-lg border border-blue-200/80 cursor-pointer flex items-center gap-1 transition-colors shrink-0">
                                    <Upload className="w-3 h-3 text-[#155EEF]" />
                                    <span>{t.replaceBtn}</span>
                                    <input
                                      type="file"
                                      accept={ACCEPTED_INPUT_TYPES}
                                      onClick={e => { e.target.value = null; }}
                                      onChange={e => e.target.files[0] && processSelectedFile(docName, e.target.files[0], maxMB)}
                                      className="hidden"
                                    />
                                  </label>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveCameraDoc(docName);
                                      setActiveCameraMaxMB(maxMB);
                                      setCameraModalOpen(true);
                                    }}
                                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold text-[11px] rounded-lg border border-blue-200/80 flex items-center gap-1 transition-colors shrink-0"
                                  >
                                    <Camera className="w-3 h-3 text-blue-600" />
                                    <span>{lang === 'ta' ? 'கேமரா' : 'Camera'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setFiles(prev => ({ ...prev, [docName]: null }))}
                                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-[11px] rounded-lg border border-rose-200/80 flex items-center gap-1 transition-colors shrink-0"
                                  >
                                    <X className="w-3 h-3 text-rose-600" />
                                    <span>{t.removeBtn}</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {hasErr && (
                              <p className="text-[11px] text-rose-600 font-bold flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{hasErr}</span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 bg-slate-50 text-center rounded-2xl text-slate-600 text-xs font-medium">
                      {lang === 'ta' ? 'இந்த சேவைக்கு ஆவணங்கள் பதிவேற்ற வேண்டிய அவசியமில்லை.' : 'No document uploads required for this service. Click continue to review.'}
                    </div>
                  )}

                  {/* INFORMATION NOTICE CARD */}
                  <div className="bg-[#F1F6FF] border border-blue-200/80 p-4 rounded-2xl flex items-start space-x-3 text-xs text-orange-900 font-medium">
                    <Info className="w-5 h-5 text-[#155EEF] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-[#061638]">{t.docNoticeTitle} </span>
                      {t.docNoticeText}
                    </div>
                  </div>

                  {/* BOTTOM ACTIONS */}
                  <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="w-full sm:w-auto justify-center px-5 py-3.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 border border-slate-200/80"
                    >
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                      <span>{t.backToDetails}</span>
                    </button>

                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3">
                      <button
                        type="button"
                        onClick={handleSaveDraft}
                        disabled={savingDraft}
                        className="w-full sm:w-auto justify-center px-4 py-3.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-bold text-xs rounded-xl border border-slate-200/80 flex items-center gap-2 transition-colors"
                      >
                        <Save className="w-4 h-4 text-[#155EEF] shrink-0" />
                        <span>{savingDraft ? t.savingDraftText : t.saveDraftBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleNextStep}
                        className="w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 group/btn"
                      >
                        <span>{t.continueToReview}</span>
                        <ArrowRight className="w-4 h-4 shrink-0 group-hover/btn:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>

                </div>
              )}

              {/* STEP 03: APPLICATION REVIEW & SUBMISSION */}
              {currentStep === 3 && (
                <div 
                  style={{ backgroundColor: siteSettings.service_card_bg || undefined }}
                  className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm space-y-6"
                >
                  
                  <div className="border-b pb-4 border-slate-100 flex items-center justify-between">
                    <h3 className="font-heading font-extrabold text-lg text-slate-900 flex items-center gap-2">
                      <FileCheck className="w-5 h-5 text-[#155EEF]" />
                      <span>{t.reviewStepTitle}</span>
                    </h3>
                    <span className="text-xs text-slate-400 font-bold">{t.finalVerificationTag}</span>
                  </div>

                  {/* APPLICANT SUMMARY */}
                  <div 
                    style={{
                      backgroundColor: siteSettings.service_form_bg || undefined,
                      borderColor: siteSettings.service_form_border || undefined
                    }}
                    className="p-5 sm:p-6 bg-slate-50/80 rounded-2xl border border-slate-200/70 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b pb-3 border-slate-200/70">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800 tracking-tight">{t.applicantDetailsTitle}</h4>
                      <button
                        onClick={() => setCurrentStep(1)}
                        className="text-xs font-bold text-[#155EEF] hover:text-orange-700 bg-white hover:bg-orange-50 border border-blue-200/80 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors shadow-2xs"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{lang === 'ta' ? 'திருத்த' : 'Edit'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs space-y-1">
                        <span className="text-slate-500 block text-xs font-medium tracking-normal capitalize leading-tight">{t.fullName}</span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm block pt-0.5">{applicantInfo.user_name || 'N/A'}</span>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs space-y-1">
                        <span className="text-slate-500 block text-xs font-medium tracking-normal capitalize leading-tight">{t.mobileNumber}</span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm block font-mono pt-0.5">{applicantInfo.user_phone || 'N/A'}</span>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs space-y-1">
                        <span className="text-slate-500 block text-xs font-medium tracking-normal capitalize leading-tight">{t.emailAddress}</span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm block truncate pt-0.5">{applicantInfo.user_email || 'N/A'}</span>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs space-y-1">
                        <span className="text-slate-500 block text-xs font-medium tracking-normal capitalize leading-tight">{t.districtLabel} / {t.stateLabel}</span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm block pt-0.5">{applicantInfo.district ? `${applicantInfo.district}, ${applicantInfo.state}` : applicantInfo.state}</span>
                      </div>
                      {Boolean(fieldValues.address || fieldValues.delivery_address || fieldValues.residential_address || applicantInfo.address) && (
                        <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs space-y-1 sm:col-span-2">
                          <span className="text-slate-500 block text-xs font-medium tracking-normal capitalize leading-tight">
                            {lang === 'ta' ? 'முகவரி' : 'Address'}
                          </span>
                          <span className="font-bold text-slate-900 text-xs sm:text-sm block pt-0.5">
                            {fieldValues.address || fieldValues.delivery_address || fieldValues.residential_address || applicantInfo.address}
                          </span>
                        </div>
                      )}
                      {Boolean(applicantInfo.aadhaar_no) && (
                        <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs space-y-1 sm:col-span-2">
                          <span className="text-slate-500 block text-xs font-medium tracking-normal capitalize leading-tight">
                            {lang === 'ta' ? 'ஆதார் எண்' : 'Aadhaar Number'}
                          </span>
                          <span className="font-bold text-slate-900 text-xs sm:text-sm block font-mono pt-0.5">
                            {applicantInfo.aadhaar_no}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* DYNAMIC FIELD VALUES SUMMARY (DEDUPLICATED) */}
                  {(() => {
                    const standardApplicantKeys = [
                      'user_name', 'full_name', 'applicant_name', 'name',
                      'user_email', 'email', 'email_address',
                      'user_phone', 'mobile', 'mobile_number', 'phone',
                      'aadhaar_no', 'aadhaar_number', '12-digit aadhaar number',
                      'address', 'residential_address',
                      'district', 'state', 'pincode', 'pin_code', '6-digit pin code'
                    ];

                    const uniqueCustomEntries = Object.entries(fieldValues).filter(([k, v]) => {
                      if (v === undefined || v === null || v === '') return false;
                      const normK = k.toLowerCase().trim();
                      return !standardApplicantKeys.includes(normK);
                    });

                    if (uniqueCustomEntries.length === 0) return null;

                    return (
                      <div 
                        style={{
                          backgroundColor: siteSettings.service_form_bg || undefined,
                          borderColor: siteSettings.service_form_border || undefined
                        }}
                        className="p-5 sm:p-6 bg-slate-50/80 rounded-2xl border border-slate-200/70 space-y-4"
                      >
                        <div className="flex items-center justify-between border-b pb-3 border-slate-200/70">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-800 tracking-tight">{t.customInputsTitle}</h4>
                          <button
                            onClick={() => setCurrentStep(1)}
                            className="text-xs font-bold text-[#155EEF] hover:text-orange-700 bg-white hover:bg-orange-50 border border-blue-200/80 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors shadow-2xs"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{lang === 'ta' ? 'திருத்த' : 'Edit'}</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {uniqueCustomEntries.map(([k, v], idx) => {
                            const fDef = service.fields ? service.fields.find(f => (f.field_name || f.name) === k) : null;
                            const rawLabel = fDef ? (fDef.field_label || fDef.label || k) : k.replace(/_/g, ' ');
                            const cleanLabel = getLocalizedFieldLabel(rawLabel, lang);
                            const valDisplay = getLocalizedOption(String(v), lang);
                            return (
                              <div key={idx} className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs space-y-1">
                                <span className="text-slate-500 block text-xs font-medium tracking-normal capitalize leading-tight">{cleanLabel}:</span>
                                <span className="font-bold text-slate-900 block text-xs sm:text-sm leading-relaxed pt-0.5">{valDisplay}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* UPLOADED DOCUMENTS SUMMARY WITH VISUAL PREVIEWS */}
                  <div className="p-6 bg-slate-50/80 rounded-2xl border border-slate-200/70 space-y-4">
                    <div className="flex items-center justify-between border-b pb-3 border-slate-200/70">
                      <div>
                        <h4 className="text-xs font-bold text-slate-700 tracking-tight">{t.uploadedDocumentsTitle}</h4>
                        <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                          {lang === 'ta' ? 'பதிவேற்றப்பட்ட சான்று ஆவணங்களின் சரிபார்ப்பு முன்னோட்டம்' : 'Visual inspection of uploaded proof documents'}
                        </p>
                      </div>
                      <button
                        onClick={() => setCurrentStep(2)}
                        className="text-xs font-semibold text-[#155EEF] hover:text-orange-700 bg-white hover:bg-orange-50 border border-blue-200/80 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors shadow-2xs"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{lang === 'ta' ? 'ஆவணங்களை மாற்ற / திருத்த' : 'Edit / Replace Docs'}</span>
                      </button>
                    </div>

                    {(() => {
                      // Filter to only display official service documents to prevent duplicate ghost cards
                      const docList = (service && service.documents && service.documents.length > 0)
                        ? service.documents.map(d => d.document_name || d.name)
                        : Object.keys(files);

                      if (docList.length === 0) {
                        return (
                          <div className="p-4 bg-white rounded-xl border border-slate-200 text-center text-xs font-medium text-slate-500">
                            {lang === 'ta' ? 'ஆவணங்கள் எதுவும் தேவைப்படவில்லை.' : 'No documents required.'}
                          </div>
                        );
                      }

                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {docList.map((dName, idx) => {
                            const displayDocName = getLocalizedDocName(dName, lang);
                            // Match file object from files state
                            const normDName = dName.toLowerCase().replace(/[^a-z0-9]+/g, '');
                            const fileKey = Object.keys(files).find(k => 
                              k === dName || k.toLowerCase().replace(/[^a-z0-9]+/g, '') === normDName
                            );
                            const fObj = fileKey ? files[fileKey] : null;

                            if (!fObj) {
                              const serviceDoc = service?.documents?.find(d => (d.document_name || d.name) === dName);
                              const isMandatory = isDocMandatory(serviceDoc);
                              return (
                                <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                    <FileText className="w-4 h-4 text-slate-400" />
                                    <span>{displayDocName}</span>
                                  </span>
                                  <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg ${
                                    isMandatory
                                      ? 'text-amber-700 bg-amber-50 border border-amber-200'
                                      : 'text-slate-600 bg-slate-100 border border-slate-200'
                                  }`}>
                                    {isMandatory
                                      ? (lang === 'ta' ? 'பதிவேற்றப்படவில்லை' : 'Not Uploaded')
                                      : (lang === 'ta' ? 'பதிவேற்றப்படவில்லை (விருப்பத்தேர்வு)' : 'Not Uploaded (Optional)')
                                    }
                                  </span>
                                </div>
                              );
                            }

                            let isImage = false;
                            let isPdf = false;
                            let previewUrl = null;
                            let fileName = 'document';
                            let fileSize = '';

                            if (fObj instanceof File || fObj instanceof Blob) {
                              fileName = fObj.name || 'document';
                              fileSize = fObj.size ? `${(fObj.size / (1024 * 1024)).toFixed(2)} MB` : '';
                              isImage = fObj.type ? fObj.type.startsWith('image/') : /\.(jpg|jpeg|png|webp|gif)$/i.test(fObj.name || '');
                              isPdf = fObj.type === 'application/pdf' || /\.pdf$/i.test(fObj.name || '');
                              if (isImage) {
                                if (fObj._previewUrl) {
                                  previewUrl = fObj._previewUrl;
                                } else {
                                  try {
                                    previewUrl = URL.createObjectURL(fObj);
                                  } catch (e) {
                                    console.warn('URL.createObjectURL failed:', e);
                                  }
                                }
                              }
                            } else if (typeof fObj === 'string') {
                              fileName = fObj.split('/').pop() || 'document';
                              previewUrl = fObj;
                              isImage = fObj.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(fObj);
                              isPdf = fObj.endsWith('.pdf');
                            } else if (typeof fObj === 'object' && fObj !== null) {
                              fileName = fObj.name || 'document';
                              fileSize = fObj.size ? `${(fObj.size / (1024 * 1024)).toFixed(2)} MB` : '';
                              previewUrl = fObj._previewUrl || fObj.url || null;
                              isImage = previewUrl ? (/\.(jpg|jpeg|png|webp|gif)$/i.test(fileName) || /\.(jpg|jpeg|png|webp|gif)$/i.test(previewUrl) || previewUrl.includes('preview-file')) : true;
                              isPdf = previewUrl ? (/\.pdf$/i.test(fileName) || /\.pdf$/i.test(previewUrl)) : false;
                            }

                            return (
                              <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-all space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span className="truncate">{displayDocName}</span>
                                  </span>
                                  {fileSize && (
                                    <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2 py-0.5 rounded-md shrink-0 font-mono">
                                      {fileSize}
                                    </span>
                                  )}
                                </div>

                                {/* THUMBNAIL BOX WITH ZOOM PREVIEW */}
                                <div className="relative group/thumb rounded-xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center min-h-[140px] max-h-[180px]">
                                  {isImage && previewUrl ? (
                                    <>
                                      <img 
                                        src={previewUrl} 
                                        alt={dName} 
                                        className="w-full h-36 object-cover group-hover/thumb:scale-105 transition-transform duration-300"
                                      />
                                      <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-xs">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewModalDoc({ title: dName, url: previewUrl, isPdf: false, fileName })}
                                          className="px-3.5 py-2 bg-white text-slate-900 font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-1.5 hover:bg-orange-500 hover:text-white transition-all transform hover:scale-105"
                                        >
                                          <Eye className="w-4 h-4" />
                                          <span>{lang === 'ta' ? 'பெரிதாக்குக' : 'Zoom Preview'}</span>
                                        </button>
                                      </div>
                                    </>
                                  ) : isPdf ? (
                                    <div className="p-4 text-center space-y-2">
                                      <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center mx-auto border border-rose-200">
                                        <FileText className="w-6 h-6" />
                                      </div>
                                      <div className="text-xs font-extrabold text-slate-800 truncate max-w-[200px] mx-auto">{fileName}</div>
                                      <span className="inline-block text-[10px] font-black uppercase text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-md">PDF Document</span>
                                    </div>
                                  ) : (
                                    <div className="p-4 text-center space-y-2">
                                      <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center mx-auto border border-emerald-200">
                                        <CheckCircle2 className="w-6 h-6" />
                                      </div>
                                      <div className="text-xs font-extrabold text-slate-800 truncate max-w-[200px] mx-auto">{fileName}</div>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center justify-between text-[11px] pt-1">
                                  <span className="text-slate-500 font-medium truncate max-w-[160px]">{fileName}</span>
                                  {previewUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewModalDoc({ title: dName, url: previewUrl, isPdf, fileName })}
                                      className="font-extrabold text-[#155EEF] hover:text-orange-700 flex items-center gap-1 hover:underline shrink-0"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>{lang === 'ta' ? 'பெரிதாக்குக' : 'Zoom Preview'}</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {/* FEE BREAKDOWN CARD */}
                  <div className="p-6 bg-orange-50/60 border border-blue-200/90 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-blue-200 pb-3">
                      <h4 className="text-xs font-extrabold text-[#061638] uppercase tracking-wider">{t.feeBreakdownTitle}</h4>
                      <span className="text-[10px] font-extrabold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-md">
                        {service.fee === 0 ? t.freeFacilitation : t.serviceFeeLabel}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs text-slate-700 font-medium">
                      <div className="flex justify-between">
                        <span>{t.serviceFeeLabel} ({service.name}):</span>
                        <span className="font-bold">₹{service.fee || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{lang === 'ta' ? 'சேவை மைய பரிசீலனை:' : 'Facilitation Desk Review:'}</span>
                        <span className="font-bold text-emerald-600">₹0 ({t.freeFacilitation})</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-blue-200 font-extrabold text-slate-900 text-sm">
                        <span>{t.totalPayableLabel}:</span>
                        <span className="text-[#155EEF] text-base font-black">₹{service.fee || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* SUBMISSION ACTIONS */}
                  <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="px-5 py-3.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 border border-slate-200/80"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.backToDocuments}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep(4);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-8 py-3.5 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 group/btn"
                    >
                      <span>{t.continueToPayment}</span>
                      <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                  </div>

                </div>
              )}

              {/* STEP 04: PAYMENT METHOD SELECTION & ORDER SUMMARY */}
              {currentStep === 4 && (
                <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-sm space-y-8">
                  
                  {/* STEP HEADER BANNER */}
                  <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 flex items-center justify-between gap-4 shadow-md">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/30 text-[#08C7E8] text-xs font-semibold">
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>{lang === 'ta' ? 'படி 04 / 04 - கட்டண முறை' : 'Step 04 / 04 — Payment Checkout'}</span>
                      </div>
                      <h3 className="font-heading font-bold text-xl sm:text-2xl text-white tracking-tight pt-1">
                        {lang === 'ta' ? 'கட்டணத்தைச் செலுத்தி விண்ணப்பத்தைச் சமர்ப்பிக்கவும்' : 'Complete Payment & Submit Application'}
                      </h3>
                    </div>
                  </div>

                  {/* HORIZONTAL PAYMENT MODE TABS */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900 tracking-tight">{t.selectPaymentOption}</h4>
                      <span className="text-xs font-medium text-slate-400">{lang === 'ta' ? 'விருப்பமான முறையை சொடுக்கவும்' : 'Click to select payment mode'}</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {/* UPI */}
                      <div
                        onClick={() => setPaymentMethod('upi')}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer text-center space-y-2.5 relative ${
                          paymentMethod === 'upi'
                            ? 'border-[#155EEF] bg-blue-50/60 ring-2 ring-[#155EEF]/20 shadow-xs'
                            : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl mx-auto flex items-center justify-center transition-colors ${
                          paymentMethod === 'upi' ? 'bg-[#155EEF] text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          <QrCode className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-slate-900">{t.upiPaymentTitle}</div>
                          <span className="inline-block text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full mt-1 border border-emerald-200/60">
                            {lang === 'ta' ? 'வேகமானது' : 'Fastest'}
                          </span>
                        </div>
                      </div>

                      {/* CARD */}
                      <div
                        onClick={() => setPaymentMethod('card')}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer text-center space-y-2.5 relative ${
                          paymentMethod === 'card'
                            ? 'border-[#155EEF] bg-blue-50/60 ring-2 ring-[#155EEF]/20 shadow-xs'
                            : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl mx-auto flex items-center justify-center transition-colors ${
                          paymentMethod === 'card' ? 'bg-[#155EEF] text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-slate-900">{t.cardPaymentTitle}</div>
                          <span className="inline-block text-xs font-semibold text-slate-500 mt-1">Visa, Mastercard</span>
                        </div>
                      </div>

                      {/* NET BANKING */}
                      <div
                        onClick={() => setPaymentMethod('netbanking')}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer text-center space-y-2.5 relative ${
                          paymentMethod === 'netbanking'
                            ? 'border-[#155EEF] bg-blue-50/60 ring-2 ring-[#155EEF]/20 shadow-xs'
                            : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl mx-auto flex items-center justify-center transition-colors ${
                          paymentMethod === 'netbanking' ? 'bg-[#155EEF] text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-slate-900">{t.netbankingTitle}</div>
                          <span className="inline-block text-xs font-semibold text-slate-500 mt-1">50+ Banks</span>
                        </div>
                      </div>

                      {/* WALLET */}
                      <div
                        onClick={() => setPaymentMethod('wallet')}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer text-center space-y-2.5 relative ${
                          paymentMethod === 'wallet'
                            ? 'border-[#155EEF] bg-blue-50/60 ring-2 ring-[#155EEF]/20 shadow-xs'
                            : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl mx-auto flex items-center justify-center transition-colors ${
                          paymentMethod === 'wallet' ? 'bg-[#155EEF] text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-slate-900">{t.walletTitle}</div>
                          <span className="inline-block text-xs font-semibold text-slate-500 mt-1">Paytm, PhonePe</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* EXECUTIVE ORDER INVOICE SUMMARY BOX */}
                  <div className="bg-slate-50/90 rounded-2xl p-6 sm:p-8 border border-slate-200/80 space-y-6">
                    <div className="flex items-center justify-between border-b pb-4 border-slate-200/80">
                      <h4 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-[#155EEF]" />
                        <span>{t.orderSummaryTitle}</span>
                      </h4>
                      <span className="text-xs font-semibold text-emerald-800 bg-emerald-100/70 border border-emerald-200 px-3 py-1 rounded-full">
                        {lang === 'ta' ? 'சரிபார்க்கப்பட்டது' : 'Verified Order'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white p-4 rounded-xl border border-slate-200/70 space-y-1.5 shadow-2xs">
                        <span className="text-[11px] font-medium text-slate-500 block">{lang === 'ta' ? 'சேவை பெயர்' : 'Service Name'}</span>
                        <span className="font-semibold text-slate-900 text-xs sm:text-sm block truncate">{service.name}</span>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200/70 space-y-1.5 shadow-2xs">
                        <span className="text-[11px] font-medium text-slate-500 block">{t.fullName}</span>
                        <span className="font-semibold text-slate-900 text-xs sm:text-sm block truncate">{applicantInfo.user_name || 'N/A'}</span>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200/70 space-y-1.5 shadow-2xs">
                        <span className="text-[11px] font-medium text-slate-500 block">{t.serviceFeeLabel}</span>
                        <span className="font-semibold text-slate-900 text-xs sm:text-sm block font-mono">₹{service.fee || 0}</span>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200/70 space-y-1.5 shadow-2xs">
                        <span className="text-[11px] font-medium text-slate-500 block">{lang === 'ta' ? 'வரிகள் & GST' : 'Applicable Taxes'}</span>
                        <span className="font-semibold text-emerald-600 text-xs sm:text-sm block">{lang === 'ta' ? 'உள்ளடக்கம் (GST Free)' : 'Included'}</span>
                      </div>
                    </div>

                    {/* HERO PAYMENT ACTION STRIP */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="space-y-1 text-center sm:text-left">
                        <span className="text-xs font-medium text-slate-500 block">{t.finalAmountPayable}</span>
                        <div className="text-3xl font-extrabold text-[#155EEF] tracking-tight font-heading">
                          {service.fee === 0 ? (lang === 'ta' ? 'இலவசம்' : 'FREE') : `₹${service.fee}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right hidden sm:block">
                          <span className="block text-xs font-bold text-slate-800">{lang === 'ta' ? 'பாதுகாப்பான செலுத்துகை' : 'Instant & Secure'}</span>
                          <span className="block text-[11px] text-slate-400 font-medium">{lang === 'ta' ? 'உடனடி உறுதிப்படுத்தல்' : 'Instant Confirmation'}</span>
                        </div>
                      </div>
                    </div>

                    {/* PHONEPE PAYMENT GATEWAY HIGHLIGHT */}
                    {service.fee > 0 && (
                      <div className="bg-gradient-to-br from-purple-50 via-white to-purple-50/40 p-5 rounded-2xl border border-purple-200/90 shadow-2xs space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#5f259f] text-white flex items-center justify-center font-bold text-sm shadow-md ring-2 ring-purple-300">
                              Pe
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900 text-sm">PhonePe Payment Gateway</span>
                                <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full border border-purple-200">
                                  Official Partner
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 font-medium">
                                {lang === 'ta' ? 'அங்கீகரிக்கப்பட்ட நேரடி கட்டண தளம்' : 'Direct, Instant & 256-Bit Encrypted Payment'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg self-start sm:self-auto font-medium">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            <span>{lang === 'ta' ? 'பாதுகாப்பானது' : 'Verified Merchant'}</span>
                          </div>
                        </div>

                        {/* Supported Payment Modes Chips */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                            {lang === 'ta' ? 'ஏற்றுக்கொள்ளப்படும் கட்டண முறைகள்' : 'Supported Payment Methods'}:
                          </span>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 shadow-2xs">
                              UPI (PhonePe, GPay, Paytm, BHIM)
                            </span>
                            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 shadow-2xs">
                              Scan & Pay (Dynamic QR)
                            </span>
                            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 shadow-2xs">
                              Debit & Credit Cards
                            </span>
                            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 shadow-2xs">
                              Net Banking (50+ Banks)
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PAYMENT TERMS AND CONDITIONS ACCEPTANCE CHECKBOX */}
                  <div className="p-4 bg-[#F1F6FF] border border-blue-200/90 rounded-2xl flex items-start space-x-3">
                    <input
                      type="checkbox"
                      id="paymentTermsCheck"
                      checked={paymentTermsAccepted}
                      onChange={(e) => setPaymentTermsAccepted(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-[#155EEF] focus:ring-orange-500 border-orange-300 cursor-pointer shrink-0"
                    />
                    <label htmlFor="paymentTermsCheck" className="text-xs text-slate-800 font-bold leading-relaxed cursor-pointer select-none">
                      {lang === 'ta' ? (
                        <>
                          நான் <Link to="/terms" target="_blank" className="text-[#155EEF] underline hover:text-orange-700">சேவை விதிகளையும் நிபந்தனைகளையும் (Terms & Conditions)</Link> மற்றும் <Link to="/privacy" target="_blank" className="text-[#155EEF] underline hover:text-orange-700">தனியுரிமைக் கொள்கையையும்</Link> வாசித்து முழுமையாக ஏற்றுக்கொள்கிறேன்.
                        </>
                      ) : (
                        <>
                          I have read and agree to the <Link to="/terms" target="_blank" className="text-[#155EEF] underline hover:text-orange-700">Terms & Conditions</Link> and <Link to="/privacy" target="_blank" className="text-[#155EEF] underline hover:text-orange-700">Privacy Policy</Link>.
                        </>
                      )}
                    </label>
                  </div>

                  {submitError && (
                    <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                      <span className="font-semibold">{submitError}</span>
                    </div>
                  )}

                  {/* BOTTOM PAYMENT ACTIONS */}
                  <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="px-5 py-3.5 bg-slate-100 hover:bg-slate-200/70 text-slate-700 font-semibold text-xs rounded-xl flex items-center gap-2 border border-slate-200/80 transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.backToReview}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!paymentTermsAccepted) return;
                        if (siteSettings?.payment_terms_enabled !== false) {
                          setNoticeModalOpen(true);
                        } else {
                          handleSubmit();
                        }
                      }}
                      disabled={submitting || !paymentTermsAccepted}
                      className={`px-7 py-3.5 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-2 ${
                        !paymentTermsAccepted || submitting
                          ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                          : 'bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] active:scale-[0.99] cursor-pointer'
                      }`}
                    >
                      {submitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>{lang === 'ta' ? 'PhonePe-க்கு மாற்றப்படுகிறது...' : 'Redirecting to PhonePe...'}</span>
                        </>
                      ) : service.fee > 0 ? (
                        <>
                          <span>{lang === 'ta' ? `PhonePe மூலம் ₹${service.fee} செலுத்துக` : `Pay ₹${service.fee} via PhonePe & Submit`}</span>
                          <Lock className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          <span>{t.submitFreeApp}</span>
                          <CheckCircle2 className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>

                </div>
              )}

            </div>

            {/* RIGHT SIDEBAR — APPLICATION SUMMARY & HELP CARD (1 COL) */}
            <div className="space-y-6 sticky top-8">
              
              {/* APPLICATION SUMMARY CARD */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b pb-3.5 border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#155EEF] flex items-center justify-center border border-orange-100">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h3 className="font-heading font-extrabold text-base sm:text-lg text-slate-900">
                      {lang === 'ta' ? 'விண்ணப்ப சுருக்கம்' : 'Application Summary'}
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-[#155EEF] bg-blue-50/80 border border-blue-200/60 px-3 py-1 rounded-full">
                    {lang === 'ta' ? 'விவரங்கள்' : 'Overview'}
                  </span>
                </div>

                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70 space-y-1">
                    <span className="text-xs font-medium text-slate-500 block">{lang === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட சேவை' : 'Selected Service'}</span>
                    <span className="font-bold text-slate-900 text-xs sm:text-sm block leading-snug">{service.name}</span>
                  </div>

                  <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70 space-y-1">
                    <span className="text-xs font-medium text-slate-500 block">{t.categoriesTitle}</span>
                    <span className="font-bold text-[#155EEF] text-xs sm:text-sm block">{service.category_name}</span>
                  </div>

                  <div className="pt-2 space-y-3">
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600 font-semibold">{t.serviceFeeLabel}:</span>
                      <span className="font-black text-[#155EEF] text-base sm:text-lg font-mono">
                        {service.fee === 0 ? (lang === 'ta' ? 'இலவசம்' : 'FREE') : `₹${service.fee}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600 font-semibold">{t.processingTimeLabel}:</span>
                      <span className="font-bold text-slate-900">{service.processing_time || (lang === 'ta' ? '3-5 வேலை நாட்கள்' : '3-5 Working Days')}</span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="text-slate-600 font-semibold">{lang === 'ta' ? 'தேவையான சான்றுகள்:' : 'Required Proofs:'}</span>
                      <span className="font-bold text-slate-900">
                        {(() => {
                          const docs = service.documents || [];
                          if (docs.length === 0) return lang === 'ta' ? 'இல்லை' : 'None';
                          const mCount = docs.filter(d => isDocMandatory(d)).length;
                          const optCount = docs.length - mCount;
                          if (mCount === 0 && optCount > 0) {
                            return lang === 'ta' ? `${optCount} விருப்பத்தேர்வு` : `${optCount} Optional`;
                          }
                          if (mCount > 0 && optCount > 0) {
                            return lang === 'ta' ? `${mCount} கட்டாயம் (${optCount} விருப்பம்)` : `${mCount} Req (${optCount} Opt)`;
                          }
                          return `${mCount} ${lang === 'ta' ? 'ஆவணம்(கள்)' : 'File(s)'}`;
                        })()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* NEED HELP CARD */}
              <div className="bg-gradient-to-br from-[#061638] via-[#071D49] to-[#155EEF] text-white rounded-3xl p-6 sm:p-7 space-y-5 shadow-lg border border-white/10 relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2 text-[#08C7E8] font-bold text-xs sm:text-sm tracking-wide">
                    <HelpCircle className="w-4 h-4 shrink-0 text-[#08C7E8]" />
                    <span>{lang === 'ta' ? 'உதவி தேவையா?' : 'Need Assistance?'}</span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-800/80">
                    {lang === 'ta' ? 'ஆன்லைன் 24/7' : 'Online Support'}
                  </span>
                </div>
                
                <div className="space-y-1.5">
                  <h4 className="font-heading font-extrabold text-base sm:text-lg text-white">
                    {lang === 'ta' ? 'விண்ணப்ப உதவி மையம்' : 'Application Help Desk'}
                  </h4>
                  <p className="text-slate-300 text-xs sm:text-sm font-normal leading-relaxed">
                    {lang === 'ta' ? 'ஆவணங்கள் அல்லது விண்ணப்பப் படிகள் குறித்து ஏதேனும் சந்தேகம் உள்ளதா? உதவி மையத்தைத் தொடர்பு கொள்ளவும்.' : 'Have questions regarding required documents or application steps? Contact our support team.'}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 text-xs sm:text-sm">
                  <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-2.5 text-slate-300 font-medium">
                      <Phone className="w-4 h-4 text-[#08C7E8] shrink-0" />
                      <span className="font-mono font-semibold text-white">+91 98940 59591</span>
                    </div>
                    <span className="text-xs text-slate-400 font-medium">{lang === 'ta' ? 'உதவி எண்' : 'Support'}</span>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl flex items-center gap-2.5 text-slate-300 font-medium">
                    <Mail className="w-4 h-4 text-[#08C7E8] shrink-0" />
                    <span className="text-xs sm:text-sm text-white">econnectindia@gmail.com</span>
                  </div>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* STEP 05: SUCCESS & PAYMENT CONFIRMATION SCREEN (STANDALONE FULL-WIDTH DASHBOARD) */}
        {currentStep === 5 && submittedApp && (
          <div className="max-w-4xl mx-auto space-y-6">
            
            {/* 1. SUCCESS HERO CARD */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200/90 shadow-md text-center space-y-4">
              <div className="w-20 h-20 bg-emerald-100/80 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner border border-emerald-200/80 ring-8 ring-emerald-50">
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-extrabold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 inline-block tracking-wider">
                  {lang === 'ta' ? 'விண்ணப்பம் சமர்ப்பிக்கப்பட்டு கட்டணம் செலுத்தப்பட்டது' : 'APPLICATION SUBMITTED & PAID'}
                </span>
                <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                  {t.appSubmittedSuccessTitle}
                </h2>
                <p className="text-slate-600 text-xs sm:text-sm max-w-lg mx-auto font-normal leading-relaxed">
                  {lang === 'ta' 
                    ? <>உங்களின் <strong className="text-slate-900 font-bold">{service.name}</strong> விண்ணப்பம் வெற்றிகரமாக சமர்ப்பிக்கப்பட்டு இ-சேவை அமைப்பில் பதிவு செய்யப்பட்டுள்ளது.</>
                    : <>Your application for <strong className="text-slate-900 font-bold">{service.name}</strong> has been successfully submitted and logged into the E-Seva system.</>
                  }
                </p>
              </div>
            </div>

            {/* 2. APPLICATION ID HIGHLIGHT CARD WITH COPY BUTTON */}
            <div className="bg-gradient-to-br from-[#061638] via-[#071D49] to-[#155EEF] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 space-y-4 text-center relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#08C7E8]/15 rounded-full blur-2xl pointer-events-none"></div>
              
              <div className="text-[11px] uppercase tracking-widest text-slate-300 font-extrabold">
                {t.yourAppIdLabel}
              </div>

              <div className="text-3xl sm:text-4xl md:text-5xl font-black text-[#08C7E8] font-mono tracking-wider drop-shadow-sm select-all">
                {submittedApp.application_number}
              </div>

              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    if (submittedApp.application_number) {
                      navigator.clipboard.writeText(submittedApp.application_number);
                      setCopiedAppId(true);
                      setTimeout(() => setCopiedAppId(false), 2000);
                    }
                  }}
                  className={`px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all flex items-center gap-2 border shadow-sm ${
                    copiedAppId 
                      ? 'bg-emerald-600 text-white border-emerald-500' 
                      : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700 hover:border-orange-500'
                  }`}
                >
                  {copiedAppId ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      <span>{t.copiedToClipboard}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#08C7E8]" />
                      <span>{t.copyAppIdBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 3. PAYMENT CONFIRMATION CARD (SPACIOUS LABELS & VALUES) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-5">
              <h3 className="font-heading font-extrabold text-base text-slate-900 flex items-center justify-between border-b pb-4 border-slate-100">
                <span className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#155EEF]" />
                  <span>{t.paymentConfirmationTitle}</span>
                </span>
                <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 px-3.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{t.paidStatusTag}</span>
                </span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium leading-tight mb-1">{t.paidAmountLabel}</span>
                  <span className="font-extrabold text-slate-900 text-sm font-mono block">₹{submittedApp.amount || service.fee || 50}</span>
                </div>

                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium leading-tight mb-1">{lang === 'ta' ? 'கட்டண நிலை' : 'Payment Status'}</span>
                  <span className="font-bold text-emerald-600 text-sm flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>{lang === 'ta' ? 'வெற்றிகரமானது' : 'Successful'}</span>
                  </span>
                </div>

                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium leading-tight mb-1">{t.transactionRefLabel}</span>
                  <span className="font-mono font-bold text-slate-900 text-xs sm:text-sm truncate block">
                    {submittedApp.payment_transaction_id || `TXN-${Date.now().toString().slice(-8)}`}
                  </span>
                </div>

                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium leading-tight mb-1">{t.dateTimeLabel}</span>
                  <span className="font-bold text-slate-800 text-xs sm:text-sm block">
                    {new Date(submittedApp.submitted_at || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. DYNAMIC APPLICATION SUMMARY CARD */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-5">
              <h3 className="font-heading font-extrabold text-base text-slate-900 border-b pb-4 border-slate-100 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#155EEF]" />
                <span>{lang === 'ta' ? 'விண்ணப்ப சுருக்கம்' : 'Application Summary'}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium mb-1">{lang === 'ta' ? 'சேவை பெயர்' : 'Service Name'}</span>
                  <span className="font-bold text-slate-900 text-xs sm:text-sm block leading-snug">{service.name}</span>
                </div>

                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium mb-1">{t.fullName}</span>
                  <span className="font-bold text-slate-900 text-xs sm:text-sm block truncate">{applicantInfo.user_name || submittedApp.user_name || 'Karthik S.'}</span>
                </div>

                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium mb-1">{lang === 'ta' ? 'விண்ணப்பித்த தேதி' : 'Application Date'}</span>
                  <span className="font-bold text-slate-900 text-xs sm:text-sm block">
                    {new Date(submittedApp.submitted_at || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70 space-y-1.5">
                  <span className="text-slate-500 block text-[11px] font-medium mb-1">{lang === 'ta' ? 'தற்போதைய நிலை' : 'Current Status'}</span>
                  <span className="font-bold text-blue-600 text-xs sm:text-sm block">{submittedApp.status || 'SUBMITTED'}</span>
                </div>
              </div>
            </div>

            {/* 5. WHAT'S NEXT? 3-STEP VISUAL WORKFLOW */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-5">
              <h3 className="font-heading font-extrabold text-base text-slate-900 border-b pb-4 border-slate-100 flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#155EEF]" />
                <span>{t.whatsNextTitle}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative">
                {/* Step 1 */}
                <div className="bg-emerald-50/70 border border-emerald-200 p-4 rounded-2xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-emerald-800 uppercase tracking-wider">{lang === 'ta' ? 'படி 01' : 'Step 01'}</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900">{t.timelineStep1Title}</h4>
                  <p className="text-[11px] text-slate-600 font-normal">{t.timelineStep1Sub}</p>
                </div>

                {/* Step 2 */}
                <div className="bg-[#F1F6FF] border border-blue-200 p-4 rounded-2xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-[#155EEF] uppercase tracking-wider">{lang === 'ta' ? 'படி 02' : 'Step 02'}</span>
                    <span className="w-2.5 h-2.5 bg-[#155EEF] rounded-full animate-ping"></span>
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900">{t.timelineStep2Title}</h4>
                  <p className="text-[11px] text-slate-600 font-normal">{t.timelineStep2Sub}</p>
                </div>

                {/* Step 3 */}
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{lang === 'ta' ? 'படி 03' : 'Step 03'}</span>
                    <Clock className="w-4 h-4 text-slate-400" />
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900">{t.timelineStep3Title}</h4>
                  <p className="text-[11px] text-slate-600 font-normal">{t.timelineStep3Sub}</p>
                </div>
              </div>
            </div>

            {/* 6. ACTION BUTTONS (Track, View My Apps, Download Receipt) */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={`/track?appId=${submittedApp.application_number}`}
                className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-[#061638] to-[#155EEF] hover:from-[#155EEF] hover:to-[#087BFF] text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
              >
                <Clock className="w-4 h-4 text-[#08C7E8]" />
                <span>{t.trackApplication}</span>
              </Link>

              {isCitizenAuthenticated && (
                <Link
                  to="/my-applications"
                  className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 border border-slate-200"
                >
                  <FileText className="w-4 h-4 text-[#155EEF]" />
                  <span>{lang === 'ta' ? 'எனது விண்ணப்பங்களைப் பார்க்க' : 'View My Applications'}</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => setShowReceiptModal(true)}
                className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 border border-slate-200 shadow-xs"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>{t.downloadPrintReceipt}</span>
              </button>
            </div>

            {/* 7. IMPORTANT INFORMATION NOTICE */}
            <div className="bg-[#F1F6FF] border border-blue-200/90 p-4 rounded-2xl flex items-start space-x-3 text-xs text-[#061638] font-medium">
              <Info className="w-5 h-5 text-[#155EEF] shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-[#061638]">{t.importantInformationTitle}: </span>
                {lang === 'ta' 
                  ? <>எதிர்கால கண்காணிப்பிற்காக உங்கள் விண்ணப்ப எண்ணை (<strong className="font-mono">{submittedApp.application_number}</strong>) சேமித்து வைத்துக் கொள்ளவும்.</>
                  : <>Please save your Application ID (<strong className="font-mono">{submittedApp.application_number}</strong>) for future reference and tracking.</>
                }
              </div>
            </div>

          </div>
        )}

        {/* LIVE CAMERA CAPTURE MODAL */}
        <CameraCaptureModal
          isOpen={cameraModalOpen}
          onClose={() => setCameraModalOpen(false)}
          onCapture={(capturedFile) => {
            if (activeCameraDoc && capturedFile) {
              processSelectedFile(activeCameraDoc, capturedFile, activeCameraMaxMB);
            }
          }}
          documentName={activeCameraDoc}
          lang={lang}
        />

        {/* FULLSCREEN DOCUMENT ZOOM PREVIEW MODAL */}
        {previewModalDoc && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200 font-sans">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-700/50">
              
              {/* MODAL HEADER */}
              <div className="px-6 py-4 bg-gradient-to-r from-[#061638] to-[#071D49] text-white flex items-center justify-between border-b border-white/10">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 bg-[#08C7E8]/20 text-[#08C7E8] rounded-xl flex items-center justify-center border border-[#08C7E8]/30">
                    <Eye className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-extrabold text-sm text-white">{previewModalDoc.title}</h3>
                    <p className="text-[10px] text-slate-400 font-medium">{previewModalDoc.fileName || 'Proof Document'}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewModalDoc(null)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* MODAL BODY PREVIEW AREA */}
              <div className="p-6 overflow-y-auto flex-1 bg-slate-950 flex items-center justify-center min-h-[300px]">
                {previewModalDoc.url ? (
                  <img
                    src={previewModalDoc.url}
                    alt={previewModalDoc.title}
                    className="max-w-full max-h-[65vh] object-contain rounded-xl shadow-2xl border border-slate-800"
                  />
                ) : (
                  <div className="text-center text-slate-400 text-xs py-10 font-medium">
                    {lang === 'ta' ? 'முன்னோட்டம் கிடைக்கவில்லை' : 'Preview Unavailable'}
                  </div>
                )}
              </div>

              {/* MODAL FOOTER */}
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-t border-slate-800">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{lang === 'ta' ? 'சரிபார்க்கப்பட்ட சான்று ஆவணம்' : 'Verified Proof Document'}</span>
                </div>

                <div className="flex items-center gap-3">
                  {previewModalDoc.url && (
                    <a
                      href={previewModalDoc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{lang === 'ta' ? 'புதிய தாவலில் திறக்க' : 'Open Full Tab'}</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setPreviewModalDoc(null)}
                    className="px-5 py-2 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] text-white text-xs font-extrabold rounded-xl transition-colors shadow-xs"
                  >
                    {lang === 'ta' ? 'மூடுக' : 'Close'}
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* OFFICIAL E-SEVA RECEIPT PREVIEW & PRINT MODAL */}
        {showReceiptModal && (
          <ReceiptModal
            application={submittedApp}
            service={service}
            applicantInfo={applicantInfo}
            fieldValues={submittedApp?.field_values || Object.entries(fieldValues).map(([k, v]) => ({ field_name: k, field_label: k, value: v }))}
            onClose={() => setShowReceiptModal(false)}
          />
        )}

      {/* ADMIN PAYMENT NOTICE POPUP MODAL */}
      {noticeModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto font-sans animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative space-y-5 my-8">
            
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#155EEF] border border-blue-200 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-[#155EEF]" />
                </div>
                <div>
                  <h3 className="font-heading font-extrabold text-base text-slate-900">
                    {lang === 'ta' ? 'அதிகாரி கட்டண அறிவிப்பு' : 'Official Payment Verification Notice'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ta' ? 'கட்டணம் செலுத்துவதற்கு முன் கவனிக்க வேண்டிய முக்கிய விவரங்கள்' : 'Important operational guidelines before payment submission'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNoticeModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ADMIN NOTICE MESSAGE CARD */}
            <div className="p-4 bg-[#F1F6FF] border border-blue-200/90 rounded-2xl text-[#101D3A] text-xs sm:text-sm font-medium leading-relaxed space-y-2">
              <div className="font-extrabold text-[#061638] text-xs flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#155EEF] shrink-0" />
                <span>{lang === 'ta' ? 'அரசு சேவை அறிவிப்பு:' : 'Official Notice:'}</span>
              </div>
              <p className="whitespace-pre-wrap leading-relaxed text-slate-800">
                {lang === 'ta'
                  ? (siteSettings?.payment_notice_ta || "ஆன்லைன் கட்டணம் செலுத்துவதற்கு முன் உங்கள் விண்ணப்பப் படிவம் மற்றும் சான்று ஆவணங்கள் அனைத்தும் சரியானவை என்பதைச் சரிபார்க்கவும்.")
                  : (siteSettings?.payment_notice_en || "Please verify that all your application form inputs and uploaded proof documents are clear and authentic before proceeding to payment.")}
              </p>
            </div>

            {/* POPUP ACTIONS */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setNoticeModalOpen(false)}
                className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                {lang === 'ta' ? 'ரத்து செய்க' : 'Cancel'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setNoticeModalOpen(false);
                  handleSubmit();
                }}
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#155EEF] to-[#087BFF] hover:from-[#061638] hover:to-[#155EEF] text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-white" />
                )}
                <span>{lang === 'ta' ? 'ஒப்புக்கொண்டு கட்டணம் செலுத்தத் தொடரவும்' : 'Accept & Proceed to Pay'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}


