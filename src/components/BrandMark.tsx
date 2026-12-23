import React, { useState } from 'react';
import { APP_LOGO_IMG } from '../data/seedData';

export type BrandMarkVariant = 'symbol' | 'horizontal' | 'stacked' | 'mono' | 'light';

interface BrandMarkProps {
  className?: string;
  size?: number;
  variant?: BrandMarkVariant;
}

const SymbolSvg: React.FC<{ size: number; mode?: 'dark' | 'light' | 'mono'; className?: string }> = ({
  size,
  mode = 'dark',
  className = '',
}) => {
  const isMono = mode === 'mono';
  const isLight = mode === 'light';
  const bgFill = isMono ? '#0F172A' : isLight ? '#FFFFFF' : '#060E1F';
  const strokeMain = isMono ? '#FFFFFF' : isLight ? '#1E3A8A' : '#38BDF8';
  const strokeCheck = isMono ? '#FFFFFF' : isLight ? '#0891B2' : '#22D3EE';
  const strokeAccent = isMono ? '#CBD5E1' : '#F59E0B';
  const strokeArc = isMono ? '#94A3B8' : isLight ? '#0891B2' : '#22D3EE';
  const borderStroke = isMono ? '#475569' : isLight ? '#CBD5E1' : '#2563EB';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="16" fill={bgFill} />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke={borderStroke}
        strokeOpacity={isLight ? 0.9 : 0.45}
        strokeWidth="1.5"
      />
      <path d="M27.5 13L31.5 17L39.5 9" stroke={strokeCheck} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {!isMono && (
        <path d="M27.5 15L31.5 19L37 13.5" stroke={strokeAccent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
      <path d="M13 21L22.2 44.5L32 27L41.8 44.5L51 21" stroke={strokeMain} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="30" r="8" stroke={isMono ? '#CBD5E1' : '#2563EB'} strokeWidth="2" strokeOpacity="0.6" strokeDasharray="36 10" />
      <path d="M12 50.5C18.5 46.8 25.2 45.2 32 45.2C38.8 45.2 45.5 46.8 52 50.5" stroke={strokeArc} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 52.8C22.2 55.2 27 56.5 32 56.5C37 56.5 41.8 55.2 46 52.8" stroke={isMono ? '#64748B' : '#2563EB'} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  size = 28,
  variant = 'symbol',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const symbol =
    variant === 'mono' || variant === 'light' || imgFailed ? (
      <SymbolSvg
        size={size}
        mode={variant === 'mono' ? 'mono' : variant === 'light' ? 'light' : 'dark'}
        className={variant === 'symbol' || variant === 'mono' || variant === 'light' ? className : ''}
      />
    ) : (
      <img
        src={APP_LOGO_IMG}
        alt="WEOPINION logo"
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        className={`rounded-xl object-cover ring-1 ring-blue-500/35 dark:ring-cyan-400/35 shrink-0 ${
          variant === 'symbol' ? className : ''
        }`}
      />
    );

  if (variant === 'symbol' || variant === 'mono' || variant === 'light') {
    return symbol;
  }

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 text-center ${className}`}>
        {symbol}
        <div>
          <div className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
            WEOPINION
          </div>
          <div className="text-[10px] font-medium tracking-wider uppercase text-blue-600 dark:text-cyan-400 mt-1">
            Real People. Verified Opinions. Live Insights.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {symbol}
      <div className="flex flex-col leading-none">
        <span className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
          WEOPINION
        </span>
        <span className="text-[9.5px] font-medium tracking-wide text-slate-500 dark:text-slate-400 mt-0.5">
          Real People. Verified Opinions. Live Insights.
        </span>
      </div>
    </div>
  );
};
