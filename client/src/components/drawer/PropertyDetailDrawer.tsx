import React from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Bookmark, CheckCircle2, Info, X } from 'lucide-react';
import {
  AGE_BANDS,
  HOUSEHOLD_INCOME_BANDS,
  TOP_8_METROS,
  type FilteredInventoryProperty,
  type MetroKey,
} from '../../types';
import { PropertyLogo } from '../brand/PropertyLogo';
import { Badge, Button, ConfidenceBadge } from '../ui/primitives';
import { formatInr, formatReach } from '../../utils/format';

interface PropertyDetailDrawerProps {
  property: FilteredInventoryProperty | null;
  onClose: () => void;
  onAddToShortlist: (id: string) => void;
  isShortlisted: boolean;
}

export const PropertyDetailDrawer: React.FC<PropertyDetailDrawerProps> = ({
  property,
  onClose,
  onAddToShortlist,
  isShortlisted,
}) => {
  if (!property) return null;

  const scaleUsers = (pct: number) =>
    Math.round((pct / 100) * property.filteredReach);

  const metroChartData = TOP_8_METROS.map((m) => ({
    name: m.label,
    color: m.color,
    users: property.filteredMetros[m.key as MetroKey],
    indiaUsers: property.metros[m.key as MetroKey].users,
    pctOfIndia: property.metros[m.key as MetroKey].pct,
  }));

  const provenanceRows = [
    { label: 'Identity & Grouping', p: property.provenance.identity },
    { label: 'Environment', p: property.provenance.environments },
    { label: 'Platform', p: property.provenance.platforms },
    { label: 'Media Type', p: property.provenance.mediaTypes },
    { label: 'Geography', p: property.provenance.geography },
    { label: 'Content Categories', p: property.provenance.contentCategories },
    { label: 'Languages', p: property.provenance.languages },
    { label: 'Rate Card CPM', p: property.provenance.cpm },
    { label: 'Floor CPM', p: property.provenance.floorCpm },
    { label: 'Total India Reach', p: property.provenance.totalReach },
    { label: 'Gender & Age Splits', p: property.provenance.gender },
    { label: 'Household Income', p: property.provenance.householdIncome },
    { label: 'Affinities', p: property.provenance.affinities },
    { label: 'Top 8 Metro Share', p: property.provenance.metroShare },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-xl bg-white dark:bg-[#161B24] h-full shadow-2xl border-l border-slate-200 dark:border-[#262E3D] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#262E3D] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <PropertyLogo propertyId={property.id} name={property.displayLabel} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  {property.displayLabel}
                </h2>
                <ConfidenceBadge level={property.quality.overallConfidence} />
              </div>
              <div className="flex flex-wrap items-center gap-1 mt-1">
                {property.environments.map((env) => (
                  <Badge key={env} variant="slate">
                    {env}
                  </Badge>
                ))}
                <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1">
                  {property.platforms.join(', ')} · {property.mediaTypes.join(', ')}
                </span>
              </div>
              {property.subtitle && (
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 truncate">
                  {property.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              variant={isShortlisted ? 'primary' : 'outline'}
              onClick={() => onAddToShortlist(property.id)}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={isShortlisted ? 'currentColor' : 'none'}
              />
              {isShortlisted ? 'Shortlisted' : 'Shortlist'}
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1E2430]"
              aria-label="Close detail drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Reach & Price Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
              <div className="text-[11px] text-blue-700 dark:text-blue-300 font-medium">
                Reach in current filters
              </div>
              <div className="text-xl font-bold text-blue-700 dark:text-blue-300 mt-0.5 tabular-nums">
                {formatReach(property.filteredReach)}
              </div>
              <div className="text-[10px] text-blue-600 dark:text-blue-400 mt-0.5">
                {property.filteredReachPct}% of India MAU
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Total India MAU
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                {formatReach(property.totalIndiaReach)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                {property.provenance.totalReach.status === 'known'
                  ? 'CSV baseline'
                  : 'Deduplicated union'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Rate Card CPM
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                {formatInr(property.cpmInr)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                {property.provenance.cpm.status === 'known' ? 'Known CSV' : 'Blended'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Floor CPM
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                {formatInr(property.floorCpmInr)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Est. negotiable floor
              </div>
            </div>
          </div>

          {/* Modelled intersection disclosure */}
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <span>{property.reachBreakdown.assumptionNote}</span>
          </div>

          {/* Quality Flags */}
          {property.quality.flags.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-amber-900 dark:text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Data Quality &amp; Provenance Notes
              </div>
              <ul className="list-disc list-inside text-[11px] text-amber-800 dark:text-amber-200 space-y-0.5">
                {property.quality.flags.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Overview metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-[#262E3D] bg-white dark:bg-[#1A202C]">
            <div>
              <div className="text-[11px] text-slate-400 font-medium">
                Original CSV Type &amp; Video Tier
              </div>
              <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                {property.originalType} ({property.sources.map((s) => s.property_name).join(' + ')})
              </div>
              <div className="mt-1">
                <Badge
                  variant={
                    property.mediaTypes.includes('Video') &&
                    (property.environments.includes('OTT') || property.environments.includes('CTV'))
                      ? 'emerald'
                      : property.mediaTypes.includes('Video')
                      ? 'amber'
                      : 'slate'
                  }
                >
                  {property.mediaTypes.includes('Video') &&
                  (property.environments.includes('OTT') || property.environments.includes('CTV'))
                    ? 'In-Stream OTT/CTV Video'
                    : property.mediaTypes.includes('Video')
                    ? 'Web Outstream / Mixed Video'
                    : 'Display Only'}
                </Badge>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Geography</div>
              <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                {property.geographies.slice(0, 5).join(', ')}
                {property.geographies.length > 5 && ` +${property.geographies.length - 5} states`}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Content Categories</div>
              <div className="flex flex-wrap gap-1 mt-1">
                {property.contentCategories.map((c) => (
                  <Badge key={c} variant="slate">
                    {c}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">
                Languages ({property.languages.length})
              </div>
              <div className="flex flex-wrap gap-1 mt-1">
                {property.languages.map((l) => (
                  <Badge key={l} variant="blue">
                    {l}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Gender Distribution */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Gender Distribution
              </h3>
              <span className="text-[11px] text-slate-400">
                of {formatReach(property.filteredReach)} · {property.provenance.gender.status} ·{' '}
                {property.provenance.gender.confidence}
              </span>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Male', data: property.gender.male },
                { label: 'Female', data: property.gender.female },
                { label: 'Unknown', data: property.gender.unknown },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-[90px_1fr_84px] items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                  <div className="h-2 bg-slate-100 dark:bg-[#232A38] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                      style={{ width: `${row.data.pct}%` }}
                    />
                  </div>
                  <span className="text-right tabular-nums text-slate-700 dark:text-slate-200 font-medium">
                    {formatReach(scaleUsers(row.data.pct))} · {row.data.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Age Distribution */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Age Bands
              </h3>
              <span className="text-[11px] text-slate-400">
                adds to 100% · {property.provenance.age.confidence}
              </span>
            </div>
            <div className="space-y-2">
              {AGE_BANDS.map((band) => {
                const split = property.age[band];
                return (
                  <div key={band} className="grid grid-cols-[90px_1fr_84px] items-center gap-2">
                    <span className="text-slate-600 dark:text-slate-300">{band}</span>
                    <div className="h-2 bg-slate-100 dark:bg-[#232A38] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                        style={{ width: `${split.pct}%` }}
                      />
                    </div>
                    <span className="text-right tabular-nums text-slate-700 dark:text-slate-200 font-medium">
                      {formatReach(scaleUsers(split.pct))} · {split.pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Household Income Distribution */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Household Income (Monthly)
              </h3>
              <span className="text-[11px] text-slate-400">
                {property.provenance.householdIncome.status} ·{' '}
                {property.provenance.householdIncome.confidence}
              </span>
            </div>
            <div className="space-y-2">
              {HOUSEHOLD_INCOME_BANDS.map((band) => {
                const split = property.householdIncome[band.key];
                return (
                  <div
                    key={band.key}
                    className="grid grid-cols-[120px_1fr_84px] items-center gap-2"
                  >
                    <div>
                      <div className="text-slate-700 dark:text-slate-200 font-medium">
                        {band.label}
                      </div>
                      <div className="text-[10px] text-slate-400">{band.range}</div>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-[#232A38] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                        style={{ width: `${split.pct}%` }}
                      />
                    </div>
                    <span className="text-right tabular-nums text-slate-700 dark:text-slate-200 font-medium">
                      {formatReach(scaleUsers(split.pct))} · {split.pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Affinities */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Affinity Segments
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {property.affinities.map((aff) => (
                <Badge key={aff} variant="default">
                  {aff}
                </Badge>
              ))}
            </div>
          </div>

          {/* Metro-wise Audience Reach Chart */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Top 8 Metros Reach ({property.top8MetroSharePct}% of India MAU)
              </h3>
              <span className="text-[11px] text-slate-400">
                {property.provenance.metroShare.confidence} confidence
              </span>
            </div>
            <div className="h-48 w-full border border-slate-200 dark:border-[#262E3D] rounded-xl p-2 bg-slate-50/40 dark:bg-[#1A202C]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metroChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={75}
                    tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number) => [formatReach(val), 'Filtered Metro Reach']}
                    contentStyle={{
                      fontSize: '11px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--tooltip-bg)',
                      border: '1px solid var(--tooltip-border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="users" radius={[0, 4, 4, 0]} barSize={14}>
                    {metroChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Estimation Methodology / Provenance Audit */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#262E3D]">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Estimation Methodology &amp; Provenance
            </h3>
            <div className="border border-slate-200 dark:border-[#262E3D] rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-[#232A38]">
              {provenanceRows.map((row) => (
                <div
                  key={row.label}
                  className="p-2.5 flex items-start justify-between gap-3 bg-white dark:bg-[#1A202C]"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 dark:text-slate-100">
                      {row.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {row.p.method}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <ConfidenceBadge level={row.p.confidence} status={row.p.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
