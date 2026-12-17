import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calculator, Info } from 'lucide-react';
import type { BudgetEstimateResponse, FilteredInventoryProperty } from '../../types';
import { api } from '../../services/api';
import { PropertyLogo } from '../brand/PropertyLogo';
import { Badge, Button, Card } from '../ui/primitives';
import { formatInr, formatNumber, formatReach } from '../../utils/format';

interface AnalyticsViewProps {
  allLiveProperties: FilteredInventoryProperty[];
  initialBudgetPropertyIds: string[];
  overviewData?: {
    byEnvironment: Array<{
      environment: string;
      count: number;
      grossReach: number;
      avgCpm: number;
    }>;
    byLanguage: Array<{
      language: string;
      count: number;
      grossReach: number;
    }>;
  };
  metroData?: {
    metros: Array<{
      key: string;
      metro: string;
      color: string;
      grossUsers: number;
      sharePct: number;
    }>;
    totalMetroGross: number;
  } | null;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  allLiveProperties,
  initialBudgetPropertyIds,
  overviewData,
  metroData,
}) => {
  const [budgetInr, setBudgetInr] = useState<number>(1_000_000);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialBudgetPropertyIds.length > 0
      ? initialBudgetPropertyIds
      : ['jiohotstar-ott', 'zee5-ott', 'jiohotstar-ctv']
  );
  const [customCpm, setCustomCpm] = useState<string>('');
  const [useFloorCpm, setUseFloorCpm] = useState<boolean>(false);
  const [estimate, setEstimate] = useState<BudgetEstimateResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialBudgetPropertyIds.length > 0) {
      setSelectedIds(initialBudgetPropertyIds);
    }
  }, [initialBudgetPropertyIds]);

  const runEstimate = async () => {
    setLoading(true);
    try {
      const parsedCustom = customCpm.trim() ? Number(customCpm) : undefined;
      const res = await api.estimateBudget({
        budgetInr: Math.max(1000, budgetInr),
        propertyIds: selectedIds,
        customCpmInr: parsedCustom && parsedCustom > 0 ? parsedCustom : undefined,
        useFloorCpm,
      });
      setEstimate(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runEstimate();
  }, [selectedIds, useFloorCpm]);

  const toggleProperty = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const tooltipStyle = {
    fontSize: '12px',
    borderRadius: '10px',
    backgroundColor: 'var(--tooltip-bg)',
    border: '1px solid var(--tooltip-border)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-5">
      {/* Budget & Reach Calculator */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#262E3D]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Campaign Budget &amp; Impressions Calculator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Formula: Estimated Impressions = (Budget ÷ CPM) × 1,000
              </p>
            </div>
          </div>

          <Button type="button" variant="primary" size="sm" onClick={runEstimate} disabled={loading}>
            Recalculate Plan
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Campaign Budget (₹ INR)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={50000}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(Number(e.target.value) || 0)}
                  className="w-full h-9 px-3 text-sm bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] dark:text-slate-100 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Override CPM (₹ optional)
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="Auto blended CPM"
                  value={customCpm}
                  onChange={(e) => setCustomCpm(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] dark:text-slate-100 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={useFloorCpm}
                  onChange={(e) => setUseFloorCpm(e.target.checked)}
                  disabled={Boolean(customCpm.trim())}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-600"
                />
                Use estimated Floor CPM
              </label>
              <div className="flex gap-1.5">
                {[500_000, 1_000_000, 2_500_000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setBudgetInr(amt)}
                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#1E2430] hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950/60 text-[11px] font-medium"
                  >
                    ₹{(amt / 100_000).toFixed(0)}L
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Select Inventory ({selectedIds.length} selected)
              </div>
              <div className="max-h-52 overflow-y-auto border border-slate-200 dark:border-[#262E3D] rounded-xl divide-y divide-slate-100 dark:divide-[#232A38] bg-slate-50/40 dark:bg-[#1A202C]">
                {allLiveProperties.map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-blue-50/40 dark:hover:bg-[#1E2430] ${
                        checked ? 'bg-blue-50/60 dark:bg-blue-950/30' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProperty(p.id)}
                          className="rounded border-slate-300 dark:border-slate-600 text-blue-600"
                        />
                        <PropertyLogo propertyId={p.id} name={p.displayLabel} size="sm" />
                        <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                          {p.displayLabel}
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0 ml-2 tabular-nums">
                        {formatInr(p.cpmInr)} · {formatReach(p.totalIndiaReach)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-3">
            {estimate && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
                    <div className="text-[11px] text-blue-700 dark:text-blue-300 font-medium">
                      Estimated Impressions
                    </div>
                    <div className="text-lg font-bold text-blue-800 dark:text-blue-200 mt-0.5 tabular-nums">
                      {formatNumber(estimate.estimatedImpressions)}
                    </div>
                    <div className="text-[10px] text-blue-600 dark:text-blue-400">
                      @ {formatInr(estimate.effectiveCpmInr)} CPM
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      Campaign Cost
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {formatInr(estimate.estimatedCampaignCostInr)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {estimate.cpmSource.replace('_', ' ')}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      Gross Inventory Reach
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {formatReach(estimate.grossSelectedIndiaReach)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Metros: {formatReach(estimate.grossSelectedTop8MetroReach)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                      Est. Deduplicated Pool
                    </div>
                    <div className="text-lg font-bold text-emerald-800 dark:text-emerald-200 mt-0.5 tabular-nums">
                      {formatReach(estimate.estimatedDeduplicatedReachMin)}–
                      {formatReach(estimate.estimatedDeduplicatedReachMax)}
                    </div>
                    <div className="text-[10px] text-emerald-700 dark:text-emerald-400">
                      Avg freq ~{estimate.avgFrequencyEstimate}x
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>{estimate.methodologyNote}</span>
                </div>

                <div className="border border-slate-200 dark:border-[#262E3D] rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-[#1A202C] border-b border-slate-200 dark:border-[#262E3D] text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Property</th>
                        <th className="py-2 px-3 font-semibold text-right">CPM</th>
                        <th className="py-2 px-3 font-semibold text-right">Alloc. Budget</th>
                        <th className="py-2 px-3 font-semibold text-right">Est. Impressions</th>
                        <th className="py-2 px-3 font-semibold text-right">India Reach</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#232A38]">
                      {estimate.perPropertyBreakdown.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-100">
                            <div className="flex items-center gap-2">
                              <PropertyLogo propertyId={row.id} name={row.name} size="sm" />
                              <span>{row.name}</span>
                              <Badge variant="slate">{row.environments[0]}</Badge>
                            </div>
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {formatInr(useFloorCpm ? row.floorCpmInr : row.cpmInr)}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {formatInr(row.allocatedBudgetInr)}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                            {formatNumber(row.estimatedImpressions)}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                            {formatReach(row.totalIndiaReach)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Environment, Language & Metro Analytics Charts */}
      {overviewData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Matching Reach by Environment
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Gross filtered reach across OTT, CTV, Mobile App and Web/mWeb
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overviewData.byEnvironment}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis
                    dataKey="environment"
                    tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => formatReach(v)}
                    tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v: number) => [formatReach(v), 'Gross Reach']}
                    contentStyle={tooltipStyle}
                  />
                  <Bar dataKey="grossReach" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Language Inventory Footprint
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Number of matching properties supporting each Indian language
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overviewData.byLanguage}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis
                    dataKey="language"
                    tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Properties" fill="#3B82F6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {metroData && metroData.metros.length > 0 && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
            Metro Reach Breakdown (Active Filter Pool)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Gross Top-8 Metro reach: {formatReach(metroData.totalMetroGross)}
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metroData.metros}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="metro"
                  tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatReach(v)}
                  tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: number) => [formatReach(v), 'Gross Metro Reach']}
                  contentStyle={tooltipStyle}
                />
                <Bar dataKey="grossUsers" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {metroData.metros.map((m) => (
                    <Cell key={m.key} fill={m.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
};
