import React from 'react';
import { TOP_8_METROS, type MetroKey } from '../../types';
import { formatReach } from '../../utils/format';

interface MetroReachBarProps {
  filteredMetros: Record<MetroKey, number>;
  filteredReach: number;
  totalIndiaReach: number;
  top8MetroSharePct: number;
  isModelledIntersection: boolean;
}

export const MetroReachBar: React.FC<MetroReachBarProps> = ({
  filteredMetros,
  filteredReach,
  totalIndiaReach,
  top8MetroSharePct,
  isModelledIntersection,
}) => {
  const sumMetros = TOP_8_METROS.reduce((s, m) => s + (filteredMetros[m.key] ?? 0), 0);
  const pctOfIndia = ((filteredReach / Math.max(1, totalIndiaReach)) * 100).toFixed(1);

  return (
    <div className="min-w-[200px] max-w-[250px]">
      <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
        <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
          {formatReach(filteredReach)}
          {isModelledIntersection && (
            <span
              className="ml-1 text-[10px] font-normal text-blue-600 dark:text-blue-400"
              title="Modelled demographic/geo intersection"
            >
              (est.)
            </span>
          )}
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {pctOfIndia}% of {formatReach(totalIndiaReach)}
        </span>
      </div>

      {/* Stacked Top-8 Metro bar */}
      <div className="h-1.5 w-full bg-slate-100 dark:bg-[#232A38] rounded-full overflow-hidden flex">
        {TOP_8_METROS.map((m) => {
          const val = filteredMetros[m.key] ?? 0;
          const widthPct = sumMetros > 0 ? (val / sumMetros) * top8MetroSharePct : 0;
          if (widthPct <= 0.2) return null;
          return (
            <div
              key={m.key}
              style={{ width: `${widthPct}%`, backgroundColor: m.color }}
              title={`${m.label}: ${formatReach(val)}`}
              className="h-full border-r border-white/40 dark:border-[#161B24]/50 last:border-r-0"
            />
          );
        })}
      </div>
      <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
        Metros: {top8MetroSharePct}% ({formatReach(sumMetros)})
      </div>
    </div>
  );
};
