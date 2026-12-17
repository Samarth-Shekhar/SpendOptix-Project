import React, { useMemo, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from './primitives';

interface MultiSelectDropdownProps {
  label: string;
  options: Array<{ value: string; label: string; sublabel?: string }>;
  selected: string[];
  onChange: (next: string[]) => void;
  searchable?: boolean;
  className?: string;
}

export const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  label,
  options,
  selected,
  onChange,
  searchable = options.length > 6,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filteredOptions = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.toLowerCase();
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, query]);

  const toggleOption = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const hasSelection = selected.length > 0;
  const summaryText =
    selected.length === 0
      ? label
      : selected.length <= 2
      ? `${label}: ${selected.join(', ')}`
      : `${label}: ${selected.length} selected`;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap max-w-[250px]',
            hasSelection
              ? 'bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100/70 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800 dark:hover:bg-blue-900/50'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-[#1E2430] dark:text-slate-200 dark:border-[#2D3648] dark:hover:bg-[#252D3C]',
            className
          )}
        >
          {hasSelection && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
          <span className="truncate">{summaryText}</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0 ml-0.5" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2 focus:outline-none dark:bg-[#161B24] dark:border-[#2D3648]"
        >
          <div className="flex items-center justify-between px-2 py-1 mb-1 border-b border-slate-100 dark:border-[#262E3D]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {label} (OR logic)
            </span>
            {hasSelection && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[11px] text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium inline-flex items-center gap-0.5"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          {searchable && (
            <div className="relative mb-1.5 px-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Filter ${label.toLowerCase()}...`}
                className="w-full h-7 pl-7 pr-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-blue-500 dark:bg-[#1E2430] dark:border-[#2D3648] dark:text-slate-100"
              />
            </div>
          )}

          <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No options match</div>
            ) : (
              filteredOptions.map((opt) => {
                const checked = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleOption(opt.value)}
                    className={cn(
                      'w-full flex items-start gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors',
                      checked
                        ? 'bg-blue-50/80 text-blue-900 dark:bg-blue-950/60 dark:text-blue-200'
                        : 'hover:bg-slate-50 text-slate-700 dark:text-slate-200 dark:hover:bg-[#1E2430]'
                    )}
                  >
                    <span
                      className={cn(
                        'w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 transition-colors',
                        checked
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-300 dark:bg-[#161B24] dark:border-slate-600'
                      )}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-medium truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
