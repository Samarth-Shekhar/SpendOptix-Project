import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitMerge,
  ShieldAlert,
  Split,
} from 'lucide-react';
import type { DataQualityReport } from '../../types';
import { Badge, Card, ConfidenceBadge } from '../ui/primitives';
import { formatInr, formatReach } from '../../utils/format';

interface DataQualityViewProps {
  report: DataQualityReport | null;
}

export const DataQualityView: React.FC<DataQualityViewProps> = ({ report }) => {
  if (!report) {
    return (
      <Card className="p-8 text-center text-xs text-slate-500">
        Loading Data Quality audit report...
      </Card>
    );
  }

  const statCards = [
    { label: 'Original CSV Rows', value: report.summary.originalCsvRecords },
    { label: 'Normalized Live Properties', value: report.summary.normalizedLiveRecords },
    { label: 'Duplicates Merged', value: report.summary.mergedDuplicateGroups },
    { label: 'CPM Outliers Flagged', value: report.summary.cpmOutliersCount },
    { label: 'Excluded Non-Indian/Utility', value: report.summary.excludedRecords },
  ];

  return (
    <div className="space-y-5 text-xs">
      {/* Top KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {statCards.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {s.label}
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {s.value}
            </div>
          </Card>
        ))}
      </div>

      {/* Automated Validation Checks */}
      <Card className="p-4 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          Automated Mathematical &amp; Consistency Checks
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {report.validationChecks.map((chk) => (
            <div
              key={chk.checkName}
              className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {chk.checkName}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {chk.details}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Duplicates Merged & Cross-Screen Separations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <GitMerge className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Duplicates &amp; Name Variants Merged
          </h3>
          {report.duplicatesAndMerges.map((dup) => (
            <div
              key={dup.mergedPropertyId}
              className="p-3 rounded-xl border border-slate-200 dark:border-[#2D3648] bg-slate-50/60 dark:bg-[#1E2430] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {dup.mergedPropertyName}
                </span>
                <Badge variant="blue">{dup.action}</Badge>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {dup.rationale}
              </p>
              <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-[#2D3648]">
                {dup.sourceRows.map((row) => (
                  <div
                    key={row.rowNumber}
                    className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300"
                  >
                    <span>
                      Row #{row.rowNumber}: <strong>{row.property_name}</strong> ({row.type})
                    </span>
                    <span>
                      {formatInr(row.cpm_inr)} · {formatReach(row.monthly_users)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Card>

        <Card className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Split className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            OTT vs CTV Formats Preserved Separately
          </h3>
          <div className="space-y-2.5">
            {report.crossScreenSeparations.map((sep) => (
              <div
                key={sep.brand}
                className="p-3 rounded-xl border border-slate-200 dark:border-[#2D3648] bg-slate-50/60 dark:bg-[#1E2430] space-y-1"
              >
                <div className="font-semibold text-slate-900 dark:text-slate-100">{sep.brand}</div>
                <div className="flex flex-wrap gap-1">
                  {sep.environments.map((e) => (
                    <Badge key={e} variant="slate">
                      {e}
                    </Badge>
                  ))}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                  {sep.rationale}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* CPM Outliers & Excluded Properties */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            CPM Outliers Detected
          </h3>
          <div className="space-y-2">
            {report.cpmOutliers.map((out) => (
              <div
                key={out.propertyId}
                className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/30 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {out.propertyName} ({out.type})
                  </span>
                  <Badge variant={out.severity === 'High' ? 'rose' : 'amber'}>
                    {formatInr(out.cpmInr)} vs ₹{out.categoryMedian} median
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">{out.handling}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Excluded Non-Indian &amp; Unsuitable Properties
          </h3>
          <div className="space-y-2">
            {report.excludedProperties.map((ex) => (
              <div
                key={ex.id}
                className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/30 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {ex.propertyName}
                  </span>
                  <Badge variant="rose">{ex.category}</Badge>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  CSV Type: {ex.type} · CPM: {formatInr(ex.cpmInr)} · MAU:{' '}
                  {formatReach(ex.monthlyUsers)}
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  {ex.reason}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Flagged Live Records */}
      <Card className="p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Flagged Live Properties &amp; Confidence Levels
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#262E3D] bg-slate-50 dark:bg-[#1A202C] text-slate-600 dark:text-slate-300">
                <th className="py-2 px-3 font-semibold">Property</th>
                <th className="py-2 px-3 font-semibold">Flags</th>
                <th className="py-2 px-3 font-semibold">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#232A38]">
              {report.flaggedProperties.map((fp) => (
                <tr key={fp.id}>
                  <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                    {fp.propertyName}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {fp.flags.map((fl) => (
                        <Badge key={fl} variant="amber">
                          {fl}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <ConfidenceBadge level={fp.confidence} />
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
