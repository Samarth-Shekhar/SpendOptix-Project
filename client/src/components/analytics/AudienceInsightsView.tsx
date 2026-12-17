import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, Users } from 'lucide-react';
import {
  AGE_BANDS,
  HOUSEHOLD_INCOME_BANDS,
  type FilteredInventoryProperty,
} from '../../types';
import { PropertyLogo } from '../brand/PropertyLogo';
import { Badge, Card } from '../ui/primitives';
import { formatInr, formatReach } from '../../utils/format';

interface AudienceInsightsViewProps {
  matchingProperties: FilteredInventoryProperty[];
  reachSummary: {
    grossIndiaReach: number;
    grossFilteredReach: number;
    estimatedDeduplicatedReach: number;
    methodologyNote: string;
  } | null;
  onOpenProperty: (prop: FilteredInventoryProperty) => void;
}

export const AudienceInsightsView: React.FC<AudienceInsightsViewProps> = ({
  matchingProperties,
  reachSummary,
  onOpenProperty,
}) => {
  // Aggregate weighted demographic distributions across the matching pool (computed dynamically)
  const aggregated = useMemo(() => {
    const total = matchingProperties.reduce((s, p) => s + p.filteredReach, 0) || 1;

    let male = 0;
    let female = 0;
    let unknown = 0;
    const ageTotals: Record<string, number> = {};
    AGE_BANDS.forEach((b) => (ageTotals[b] = 0));

    const incomeTotals: Record<string, number> = {};
    HOUSEHOLD_INCOME_BANDS.forEach((b) => (incomeTotals[b.key] = 0));

    for (const p of matchingProperties) {
      const w = p.filteredReach;
      male += (p.gender.male.pct / 100) * w;
      female += (p.gender.female.pct / 100) * w;
      unknown += (p.gender.unknown.pct / 100) * w;

      for (const band of AGE_BANDS) {
        ageTotals[band] += (p.age[band].pct / 100) * w;
      }
      for (const inc of HOUSEHOLD_INCOME_BANDS) {
        incomeTotals[inc.key] += (p.householdIncome[inc.key].pct / 100) * w;
      }
    }

    return {
      gender: [
        { label: 'Male', pct: Math.round((male / total) * 100), users: Math.round(male) },
        { label: 'Female', pct: Math.round((female / total) * 100), users: Math.round(female) },
        { label: 'Unknown', pct: Math.round((unknown / total) * 100), users: Math.round(unknown) },
      ],
      age: AGE_BANDS.map((band) => ({
        band,
        pct: Math.round((ageTotals[band] / total) * 100),
        users: Math.round(ageTotals[band]),
      })),
      income: HOUSEHOLD_INCOME_BANDS.map((b) => ({
        label: b.label,
        range: b.range,
        pct: Math.round((incomeTotals[b.key] / total) * 100),
        users: Math.round(incomeTotals[b.key]),
      })),
    };
  }, [matchingProperties]);

  const tooltipStyle = {
    fontSize: '12px',
    borderRadius: '10px',
    backgroundColor: 'var(--tooltip-bg)',
    border: '1px solid var(--tooltip-border)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-4">
      {/* Top Rollup Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <Card className="p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Matching Properties
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            {matchingProperties.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Driven by current Explorer filters
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Gross Filtered Reach
          </div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
            {reachSummary ? formatReach(reachSummary.grossFilteredReach) : '—'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Sum across matching properties (includes overlap)
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Indicative Deduplicated Reach
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {reachSummary ? formatReach(reachSummary.estimatedDeduplicatedReach) : '—'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Modelled incremental overlap discount
          </div>
        </Card>
      </div>

      {reachSummary && (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <span>{reachSummary.methodologyNote}</span>
        </div>
      )}

      {/* Demographic Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Blended Gender Split
            </h3>
          </div>
          <div className="space-y-2.5 text-xs">
            {aggregated.gender.map((g) => (
              <div key={g.label} className="space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {g.label}
                  </span>
                  <span className="tabular-nums text-slate-500 dark:text-slate-400">
                    {formatReach(g.users)} · {g.pct}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-[#232A38] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                    style={{ width: `${g.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Blended Age Distribution
          </h3>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aggregated.age}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="band"
                  tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  unit="%"
                  tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v: number) => [`${v}%`, 'Share']} contentStyle={tooltipStyle} />
                <Bar dataKey="pct" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Household Income Mix
          </h3>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aggregated.income}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  unit="%"
                  tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v: number) => [`${v}%`, 'Share']} contentStyle={tooltipStyle} />
                <Bar dataKey="pct" fill="#3B82F6" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Top Properties by Filtered Audience Fit */}
      <Card className="p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Top Matching Properties by Filtered Audience Reach
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-[#1A202C] border-b border-slate-200 dark:border-[#262E3D] text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-2 px-3 font-semibold">Property</th>
                <th className="py-2 px-3 font-semibold">Environments</th>
                <th className="py-2 px-3 font-semibold text-right">Filtered Reach</th>
                <th className="py-2 px-3 font-semibold text-right">Female %</th>
                <th className="py-2 px-3 font-semibold text-right">Age 25–34 %</th>
                <th className="py-2 px-3 font-semibold text-right">Metro Share</th>
                <th className="py-2 px-3 font-semibold text-right">CPM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#232A38]">
              {matchingProperties.slice(0, 10).map((p) => (
                <tr
                  key={p.id}
                  onClick={() => onOpenProperty(p)}
                  className="cursor-pointer hover:bg-blue-50/40 dark:hover:bg-[#1E2430]"
                >
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                      <PropertyLogo propertyId={p.id} name={p.displayLabel} size="sm" />
                      <span>{p.displayLabel}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {p.environments.map((e) => (
                        <Badge key={e} variant="slate">
                          {e}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                    {formatReach(p.filteredReach)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{p.gender.female.pct}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{p.age['25–34'].pct}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{p.top8MetroSharePct}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-medium">
                    {formatInr(p.cpmInr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
