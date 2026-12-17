import React from 'react';
import { cn } from '../ui/primitives';

interface SpendOptixLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const SpendOptixLogoMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn('shrink-0', className)}
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="9" className="fill-blue-600 dark:fill-blue-500" />
    {/* Ascending analytics bars */}
    <rect x="8" y="21" width="4" height="7" rx="1.2" className="fill-blue-200/90" />
    <rect x="14.5" y="16" width="4" height="12" rx="1.2" className="fill-blue-100" />
    <rect x="21" y="10.5" width="4" height="17.5" rx="1.2" fill="#FFFFFF" />
    {/* Broadcast signal arc */}
    <path
      d="M23.5 7.2C26.7 7.2 29.3 9.8 29.3 13"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M17.5 8.5C19 7.8 20.6 7.4 22.3 7.3"
      stroke="#93C5FD"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export const SpendOptixLogo: React.FC<SpendOptixLogoProps> = ({
  compact = false,
  size = 'md',
  className,
}) => {
  const markSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <SpendOptixLogoMark className={markSize} />
      {!compact && (
        <div className="leading-none">
          <div className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Spend<span className="text-blue-600 dark:text-blue-400">Optix</span>
          </div>
          <div className="text-[10px] font-medium tracking-wide text-slate-500 dark:text-slate-400 mt-0.5">
            Media Intelligence
          </div>
        </div>
      )}
    </div>
  );
};
