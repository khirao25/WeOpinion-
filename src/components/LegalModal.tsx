import React from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  open: boolean;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="WEOPINION Policies and Privacy"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Privacy, Legal & Advertising Policies
          </h2>
          <button
            type="button"
            aria-label="Close policies modal"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <section>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">1. Privacy & Data Protection (DPDP / GDPR Ready)</h3>
            <p className="mt-1">
              Personal identifiers including email addresses, mobile numbers, credentials, and payment details are never exposed publicly or shared with advertisers or companies. Anonymous voting strictly suppresses voter identities, and geographic analytics withhold small country buckets below the administrator-defined privacy threshold.
            </p>
          </section>
          <section>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">2. Polling Integrity & Methodology</h3>
            <p className="mt-1">
              One current vote is enforced per verified account per poll. Views, clicks, likes, shares, and comments are reported separately from verified votes. Online polls reflect participating verified users and are not represented as statistically stratified national censuses.
            </p>
          </section>
          <section>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">3. Advertising & Commercial Disclosure</h3>
            <p className="mt-1">
              All paid campaigns and company commercial polls carry explicit Sponsored labels. External destination URLs require HTTPS and safety validation. Purchasing distribution or advertising never influences poll results or unlocks private voter records.
            </p>
          </section>
          <section>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">4. Review Notice</h3>
            <p className="mt-1">
              Final production launch requires independent legal counsel review for India DPDP Act, GDPR, tax/GST compliance, and regional consumer protection rules.
            </p>
          </section>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};
