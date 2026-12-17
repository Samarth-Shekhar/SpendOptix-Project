import React from 'react';
import { CheckCircle2, Globe2, IndianRupee, Layers, Tv2 } from 'lucide-react';
import { Card } from '../ui/primitives';
import { formatInr, formatReach } from '../../utils/format';

interface KpiCardsProps {
  kpis?: {
    totalInventoryProperties: number;
    matchingProperties: number;
    totalIndiaMonthlyReachGross: number;
    matchingFilteredReachGross: number;
    matchingIndiaReachGross: number;
    averageCpmInr: number;
    averageFloorCpmInr: number;
    availablePlatformsCount: number;
    availablePlatforms: string[];
  };
  loading: boolean;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ kpis, loading }) => {
  const cards = [
    {
      label: 'Total Inventory Properties',
      value: loading || !kpis ? '—' : String(kpis.totalInventoryProperties),
      sub: 'Live Indian properties (30 CSV rows)',
      icon: Layers,
    },
    {
      label: 'Total India Monthly Reach',
      value: loading || !kpis ? '—' : formatReach(kpis.totalIndiaMonthlyReachGross),
      sub: 'Gross monthly users across live supply',
      icon: Globe2,
    },
    {
      label: 'Average CPM',
      value:
        loading || !kpis
          ? '—'
          : kpis.matchingProperties > 0
          ? formatInr(kpis.averageCpmInr)
          : '₹0',
      sub:
        kpis && kpis.matchingProperties > 0
          ? `Avg Floor: ${formatInr(kpis.averageFloorCpmInr)} across matches`
          : 'No matching properties',
      icon: IndianRupee,
    },
    {
      label: 'Available Platforms',
      value: loading || !kpis ? '—' : String(kpis.availablePlatformsCount),
      sub: kpis?.availablePlatforms.join(', ') || 'Android, iOS, Web, CTV',
      icon: Tv2,
    },
    {
      label: 'Matching Properties',
      value: loading || !kpis ? '—' : String(kpis.matchingProperties),
      sub:
        kpis && kpis.matchingProperties > 0
          ? `Filtered gross reach: ${formatReach(kpis.matchingFilteredReachGross)}`
          : 'Adjust filters to unlock matches',
      icon: CheckCircle2,
      highlight: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Card key={c.label} className="p-4 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2.5">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {c.label}
                </div>
                <div
                  className={`mt-1.5 text-2xl font-bold tracking-tight tabular-nums ${
                    c.highlight
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {c.value}
                </div>
              </div>
              <div className="w-8 h-8 rounded-lg border border-slate-200/80 dark:border-[#2D3648] bg-slate-50/70 dark:bg-[#1E2430] flex items-center justify-center text-slate-500 dark:text-slate-300 shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div
              className="mt-2.5 pt-2 border-t border-slate-100 dark:border-[#232A38] text-[11px] text-slate-500 dark:text-slate-400 truncate"
              title={c.sub}
            >
              {c.sub}
            </div>
          </Card>
        );
      })}
    </div>
  );
};
