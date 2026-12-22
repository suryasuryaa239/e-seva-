import React from 'react';
import { Link } from 'react-router-dom';
import { Landmark, ArrowLeft, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#F1F6FF] flex items-center justify-center px-4 py-12">
      <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/90 shadow-xl max-w-lg w-full text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-[#F1F6FF] text-[#155EEF] border border-[#155EEF]/20 flex items-center justify-center mx-auto">
          <Landmark className="w-8 h-8" />
        </div>
        
        <div>
          <span className="text-4xl font-extrabold text-[#155EEF] tracking-tight">404</span>
          <h2 className="font-heading font-extrabold text-2xl text-[#061638] mt-2">Page Not Found</h2>
          <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
            The requested service page or route does not exist or has been moved within the E-Seva portal.
          </p>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/"
            className="bg-[#061638] hover:bg-[#155EEF] text-white font-bold text-xs px-6 py-3 rounded-xl shadow transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Home
          </Link>
          <Link
            to="/services"
            className="bg-[#F1F6FF] hover:bg-slate-200 text-[#061638] font-bold text-xs px-6 py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" /> Browse Services
          </Link>
        </div>
      </div>
    </div>
  );
}
