import React, { useState, useEffect } from 'react';
import { Mail, Phone, MapPin, Send, MessageSquare, Clock } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import Breadcrumbs from '../components/Breadcrumbs';

export default function ContactUs() {
  const { addToast } = useToast();
  const [siteInfo, setSiteInfo] = useState({
    contact_phone: '+91 98940 59591',
    social_whatsapp: '+91 98940 59591',
    contact_email: 'econnectindia@gmail.com',
    contact_address: '45, New Bus stand complex, Sathyamangalam-638402.',
    working_hours: 'Mon - Sat: 8:00 AM - 8:00 PM'
  });

  useEffect(() => {
    fetch('/api/settings')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data) setSiteInfo(prev => ({ ...prev, ...data }));
      })
      .catch(() => {});
  }, []);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok) {
        addToast('Message sent! An support ticket has been created.', 'success');
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
      } else {
        addToast(data.error || 'Failed to send message', 'error');
      }
    } catch (e) {
      addToast('Server error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Help & Contact Support' }]} />

      <div className="bg-gradient-to-br from-[#061638] via-[#071D49] to-[#155EEF] text-white p-8 rounded-3xl shadow-xl">
        <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white">
          Citizen Helpdesk & Support Center
        </h1>
        <p className="text-slate-200 text-sm mt-2">
          Reach out to our official e-Governance technical assistance team for help with application submissions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Contact Info Cards */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#F1F6FF] text-[#155EEF] flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#061638]">Helpline & WhatsApp Support</h4>
              <p className="text-xs text-[#64748B] mt-1 font-mono font-bold">{siteInfo.contact_phone || '+91 98940 59591'}</p>
              {siteInfo.social_whatsapp && (
                <p className="text-xs text-emerald-600 mt-0.5 font-mono font-bold">WhatsApp: {siteInfo.social_whatsapp}</p>
              )}
              <p className="text-[11px] text-slate-400">{siteInfo.working_hours || 'Mon - Sat: 8:00 AM - 8:00 PM'}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#F1F6FF] text-[#155EEF] flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#061638]">Official Support Email</h4>
              <p className="text-xs text-[#64748B] mt-1 font-medium">{siteInfo.contact_email || 'econnectindia@gmail.com'}</p>
              <p className="text-[11px] text-slate-400">Guaranteed 24-hour SLA response</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#F1F6FF] text-[#155EEF] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#061638]">EConnect Office</h4>
              <p className="text-xs text-[#64748B] mt-1">
                {siteInfo.contact_address || '45, New Bus stand complex, Sathyamangalam-638402.'}
              </p>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-sm space-y-6">
          <h3 className="font-heading font-bold text-xl text-[#061638]">
            Submit a Technical Inquiry or Feedback
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs sm:text-sm font-bold text-slate-700 block mb-1.5">Your Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Karthik Subramanian"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-50 text-slate-900 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2.5 sm:py-3 border border-slate-300 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs sm:text-sm font-bold text-slate-700 block mb-1.5">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="user@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-50 text-slate-900 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2.5 sm:py-3 border border-slate-300 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs sm:text-sm font-bold text-slate-700 block mb-1.5">Mobile Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="9876543210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: sanitizePhone ? sanitizePhone(e.target.value) : e.target.value })}
                  className="w-full bg-slate-50 text-slate-900 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2.5 sm:py-3 border border-slate-300 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs sm:text-sm font-bold text-slate-700 block mb-1.5">Subject / Application ID</label>
                <input
                  type="text"
                  placeholder="Issue with PAN card application"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full bg-slate-50 text-slate-900 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2.5 sm:py-3 border border-slate-300 outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs sm:text-sm font-bold text-slate-700 block mb-1.5">Inquiry Details *</label>
              <textarea
                rows={4}
                required
                placeholder="Describe your issue or query..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full bg-slate-50 text-slate-900 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2.5 sm:py-3 border border-slate-300 outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm px-6 py-3 rounded-xl shadow transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending Ticket...' : 'Send Inquiry Message'}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
