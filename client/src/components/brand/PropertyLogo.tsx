import React, { useState } from 'react';
import { getPropertyLogoMeta } from '../../data/propertyLogoRegistry';
import { cn } from '../ui/primitives';

interface PropertyLogoProps {
  propertyId: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const PropertyLogo: React.FC<PropertyLogoProps> = ({
  propertyId,
  name,
  size = 'md',
  className,
}) => {
  const [imgError, setImgError] = useState(false);
  const meta = getPropertyLogoMeta(propertyId, name);

  const dims =
    size === 'sm'
      ? 'w-6 h-6 rounded-md text-[10px]'
      : size === 'lg'
      ? 'w-10 h-10 rounded-xl text-xs'
      : 'w-8 h-8 rounded-lg text-[11px]';

  const frameStyle =
    meta.frameBg === 'dark'
      ? 'bg-slate-900 border-slate-700'
      : 'bg-white border-slate-200 dark:border-slate-700';

  if (meta.logoPath && !imgError) {
    return (
      <div
        className={cn(
          'shrink-0 border flex items-center justify-center overflow-hidden p-1 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
          dims,
          frameStyle,
          className
        )}
        title={`${meta.brandName} (${meta.sourceDomain})`}
      >
        <img
          src={meta.logoPath}
          alt={meta.brandName}
          onError={() => setImgError(true)}
          className="w-full h-full object-contain select-none"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'shrink-0 flex items-center justify-center font-bold tracking-tight select-none border border-black/10 dark:border-white/10',
        dims,
        className
      )}
      style={{ backgroundColor: meta.accentBg, color: meta.accentText }}
      title={meta.brandName}
    >
      {meta.initials}
    </div>
  );
};
