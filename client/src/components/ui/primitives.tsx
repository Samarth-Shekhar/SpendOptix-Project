import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ConfidenceLevel } from '../../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...props
}) => {
  const variants = {
    primary:
      'bg-blue-600 text-white hover:bg-blue-700 border border-blue-600 dark:bg-blue-500 dark:hover:bg-blue-600 dark:border-blue-500 shadow-sm',
    secondary:
      'bg-slate-900 text-white hover:bg-slate-800 border border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:border-slate-100 shadow-sm',
    outline:
      'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 dark:bg-[#161B24] dark:text-slate-200 dark:border-[#262E3D] dark:hover:bg-[#1E2430] shadow-sm',
    ghost:
      'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#1E2430] dark:hover:text-slate-100 border border-transparent',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 border border-rose-600 shadow-sm',
  };

  const sizes = {
    sm: 'h-8 px-2.5 text-xs rounded-lg',
    md: 'h-9 px-3.5 text-sm rounded-lg',
    lg: 'h-10 px-4 text-sm rounded-lg',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className,
}) => {
  const variants = {
    default:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
    blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
    emerald:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    amber:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    slate:
      'bg-slate-50 text-slate-600 border-slate-200 dark:bg-[#1E2430] dark:text-slate-300 dark:border-[#2D3648]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border whitespace-nowrap',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
};

export const ConfidenceBadge: React.FC<{
  level: ConfidenceLevel;
  status?: 'known' | 'estimated';
}> = ({ level, status }) => {
  const variant =
    level === 'High' ? 'emerald' : level === 'Medium' ? 'amber' : 'rose';
  return (
    <Badge variant={variant}>
      {status ? `${status === 'known' ? 'Known' : 'Est.'} · ` : ''}
      {level}
    </Badge>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <div
    className={cn(
      'bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#161B24] dark:border-[#262E3D] dark:shadow-none',
      className
    )}
  >
    {children}
  </div>
);
