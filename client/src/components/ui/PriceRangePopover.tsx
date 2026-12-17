import React, { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from './primitives';

interface PriceRangePopoverProps {
  min: number | null;
  max: number | null;
  onChange: (min: number | null, max: number | null) => void;
}

export const PriceRangePopover: React.FC<PriceRangePopoverProps> = ({
  min,
  max,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const hasValue = min !== null || max !== null;

  const labelText = !hasValue
    ? 'Floor CPM (₹)'
    : min !== null && max !== null
    ? `Floor CPM (₹): ₹${min}–₹${max}`
    : max !== null
    ? `Floor CPM (₹): ≤ ₹${max}`
    : `Floor CPM (₹): ≥ ₹${min}`;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap',
            hasValue
              ? 'bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100/70 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-[#1E2430] dark:text-slate-200 dark:border-[#2D3648] dark:hover:bg-[#252D3C]'
          )}
        >
          {hasValue && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
          <span>{labelText}</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-72 bg-white border border-slate-200 rounded-xl shadow-xl p-3 focus:outline-none dark:bg-[#161B24] dark:border-[#2D3648]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Floor CPM Range (INR)
            </span>
            {hasValue && (
              <button
                type="button"
                onClick={() => onChange(null, null)}
                className="text-[11px] text-blue-600 dark:text-blue-400 font-medium inline-flex items-center gap-0.5"
              >
                <X className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 mb-3">
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Min (₹)
              </label>
              <input
                type="number"
                min={0}
                placeholder="e.g. 40"
                value={min ?? ''}
                onChange={(e) =>
                  onChange(e.target.value === '' ? null : Number(e.target.value), max)
                }
                className="w-full h-8 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 dark:bg-[#1E2430] dark:border-[#2D3648] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Max (₹)
              </label>
              <input
                type="number"
                min={0}
                placeholder="e.g. 250"
                value={max ?? ''}
                onChange={(e) =>
                  onChange(min, e.target.value === '' ? null : Number(e.target.value))
                }
                className="w-full h-8 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 dark:bg-[#1E2430] dark:border-[#2D3648] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5 font-medium">
            Quick presets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Under ₹75', min: null, max: 75 },
              { label: 'Under ₹150', min: null, max: 150 },
              { label: 'Under ₹250', min: null, max: 250 },
              { label: '₹150–₹250', min: 150, max: 250 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.min, preset.max)}
                className="px-2 py-1 text-[11px] rounded-md bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 transition-colors dark:bg-[#1E2430] dark:text-slate-300 dark:hover:bg-blue-950/60 dark:hover:text-blue-300"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
