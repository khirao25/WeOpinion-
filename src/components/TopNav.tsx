import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { getUiText } from '../data/languages';
import type { UserProfile } from '../types';

export type AppView =
  | 'explore'
  | 'create'
  | 'ai'
  | 'business'
  | 'orgs'
  | 'advertiser'
  | 'pricing'
  | 'analytics'
  | 'admin'
  | 'profile';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: UserProfile | null;
  language?: string;
  onOpenAuth: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onNavigate,
  user,
  language = 'en',
  onOpenAuth,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getUiText(language);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'explore', label: t.navExplore },
    { id: 'create', label: t.navCreate },
    { id: 'ai', label: t.navAi },
    { id: 'business', label: t.navBusiness },
    { id: 'admin', label: t.navAdmin },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#060E1F]/95 backdrop-blur-sm">
      {/* Strict 3-zone Top Bar Contract */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark only */}
        <button
          type="button"
          onClick={() => {
            onNavigate('explore');
            setMobileOpen(false);
          }}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BrandMark size={28} />
          <span>WEOPINION</span>
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const active =
              activeView === item.id ||
              (item.id === 'business' && (activeView === 'advertiser' || activeView === 'orgs'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-blue-700 dark:text-cyan-400'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-5 h-0.5 bg-blue-600 dark:bg-cyan-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#060E1F] dark:bg-blue-600 text-white hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
            >
              {user.displayName}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] px-4 py-3 space-y-1"
        >
          {[
            ...navItems,
            { id: 'orgs' as AppView, label: 'Register Organization' },
            { id: 'advertiser' as AppView, label: 'Advertiser' },
            { id: 'pricing' as AppView, label: t.plansPricing },
            { id: 'profile' as AppView, label: 'Account & Settings' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeView === item.id
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-cyan-400'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};
