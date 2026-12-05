import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md';
  showTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showTagline = false }) => {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const textClass = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} bg-accent-primary flex items-center justify-center text-white shadow-sm`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M12 3v3m0 12v3M4.9 6.5l2.2 1.8m9.8 7.4 2.2 1.8M4.9 17.5l2.2-1.8m9.8-7.4 2.2-1.8" strokeLinecap="round" />
          <circle cx="12" cy="12" r="4" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textClass} font-semibold tracking-tight text-ink-primary`}>
          Interview<span className="text-accent-primary">IQ</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-ink-secondary mt-0.5">
            Practice. Improve. Get Hired.
          </span>
        )}
      </div>
    </div>
  );
};
