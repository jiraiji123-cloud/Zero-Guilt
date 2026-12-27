import React, { useState } from 'react';

export const ZERO_GUILT_LOGO_SRC = '/src/assets/images/zero_guilt_logo_icon_1798400675726.jpg';

interface ZeroGuiltLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  tone?: 'light' | 'dark';
  subtitle?: string;
}

const SIZE_MAP = {
  sm: 'h-8 w-8 rounded-lg',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-14 w-14 rounded-2xl',
};

export const ZeroGuiltLogo: React.FC<ZeroGuiltLogoProps> = ({
  size = 'sm',
  showWordmark = true,
  tone = 'light',
  subtitle,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0">
      {!imgFailed ? (
        <img
          src={ZERO_GUILT_LOGO_SRC}
          alt="Zero Guilt emblem"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${SIZE_MAP[size]} object-cover shrink-0 shadow-xs`}
        />
      ) : (
        <span
          className={`${SIZE_MAP[size]} bg-slate-900 flex items-center justify-center shrink-0`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 64 64" className="w-[72%] h-[72%]">
            <circle cx="32" cy="32" r="24" fill="none" stroke="#FFFFFF" strokeWidth="6" />
            <path d="M18 22 H44 L22 44 H44" fill="none" stroke="#10B981" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
      {showWordmark && (
        <span className="flex flex-col leading-none text-left">
          <span
            className={`font-display font-extrabold tracking-tight whitespace-nowrap ${
              size === 'lg' ? 'text-3xl' : size === 'md' ? 'text-2xl' : 'text-[22px]'
            } ${tone === 'dark' ? 'text-white' : 'text-slate-900'}`}
          >
            Zero Guilt
          </span>
          {subtitle && (
            <span className={`mt-0.5 text-[10px] font-medium ${tone === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
