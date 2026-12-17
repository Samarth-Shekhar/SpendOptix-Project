import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import {
  TOP_8_METROS,
  type FilteredInventoryProperty,
  type SortDirection,
  type SortField,
} from '../../types';
import { PropertyLogo } from '../brand/PropertyLogo';
import { Badge, Button, Card, ConfidenceBadge } from '../ui/primitives';
import { formatInr, formatReach } from '../../utils/format';
import { MetroReachBar } from './MetroReachBar';

interface InventoryTableProps {
  items: FilteredInventoryProperty[];
  totalMatching: number;
  page: number;
  limit: number;
  totalPages: number;
  sortBy: SortField;
  sortDir: SortDirection;
  onSort: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onOpenProperty: (prop: FilteredInventoryProperty) => void;
  onAddToShortlist: (ids: string[]) => void;
  onSendToBudget: (ids: string[]) => void;
  onExportCsv: (onlySelected: boolean) => void;
  shortlistedIdsSet: Set<string>;
  emptyStateSuggestions: string[];
  onClearAllFilters: () => void;
  summary: {
    avgCpmInr: number;
    combinedGrossFilteredReach: number;
    overlapWarning: string;
  };
  loading: boolean;
}

export const InventoryTable: React.FC<InventoryTableProps> = ({
  items,
  totalMatching,
  page,
  limit,
  totalPages,
  sortBy,
  sortDir,
  onSort,
  onPageChange,
  onLimitChange,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onOpenProperty,
  onAddToShortlist,
  onSendToBudget,
  onExportCsv,
  shortlistedIdsSet,
  emptyStateSuggestions,
  onClearAllFilters,
  summary,
  loading,
}) => {
  const allVisibleSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));

  const SortHeader: React.FC<{ field: SortField; label: string; align?: 'left' | 'right' }> = ({
    field,
    label,
    align = 'left',
  }) => {
    const active = sortBy === field;
    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 ${
          align === 'right' ? 'justify-end w-full' : ''
        }`}
      >
        <span>{label}</span>
        {active ? (
          sortDir === 'asc' ? (
            <ArrowUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          ) : (
            <ArrowDown className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 opacity-40" />
        )}
      </button>
    );
  };

  return (
    <Card className="overflow-hidden">
      {/* Top Summary & Metro Legend */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-[#262E3D] bg-slate-50/60 dark:bg-[#1A202C]/60 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {totalMatching} {totalMatching === 1 ? 'property' : 'properties'} match
            </span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span>
              Avg CPM{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {formatInr(summary.avgCpmInr)}
              </strong>
            </span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="inline-flex items-center gap-1">
              Combined reach{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {formatReach(summary.combinedGrossFilteredReach)}
              </strong>{' '}
              <span className="text-slate-500 dark:text-slate-400">(gross, may overlap)</span>
              <span title={summary.overlapWarning}>
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => onSort(e.target.value as SortField)}
                className="h-7 px-2 text-xs bg-white dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] dark:text-slate-100 rounded-md focus:outline-none focus:border-blue-500"
              >
                <option value="filteredReach">Filtered Reach</option>
                <option value="totalIndiaReach">Total India Reach</option>
                <option value="top8MetroUsers">Top 8 Metro Reach</option>
                <option value="cpmInr">CPM (₹)</option>
                <option value="floorCpmInr">Floor CPM (₹)</option>
                <option value="femalePct">Female Share %</option>
                <option value="age25_34Pct">Age 25–34 Share %</option>
                <option value="premiumIncomePct">Premium HHI %</option>
                <option value="name">Property Name</option>
              </select>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onExportCsv(false)}
              disabled={totalMatching === 0}
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Metro Legend + Selection Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Metro share:
            </span>
            {TOP_8_METROS.map((m) => (
              <span key={m.key} className="inline-flex items-center gap-1">
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: m.color }}
                />
                {m.label}
              </span>
            ))}
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-2.5 py-1 rounded-lg">
              <span className="text-xs font-semibold text-blue-800 dark:text-blue-200">
                {selectedIds.length} selected
              </span>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => onAddToShortlist(selectedIds)}
                className="h-7 text-[11px]"
              >
                <Bookmark className="w-3 h-3" />
                Save to Shortlist
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onSendToBudget(selectedIds)}
                className="h-7 text-[11px]"
              >
                <Calculator className="w-3 h-3" />
                Budget Estimate
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onExportCsv(true)}
                className="h-7 text-[11px]"
              >
                <Download className="w-3 h-3" />
                Export Selected
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Empty State */}
      {!loading && items.length === 0 ? (
        <div className="p-10 text-center max-w-lg mx-auto">
          <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-[#1E2430] text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto mb-3">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No inventory properties match all active filters
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Because different filter categories combine with AND logic, one or more strict
            criteria narrowed the result set to zero.
          </p>

          {emptyStateSuggestions.length > 0 && (
            <div className="mt-4 text-left bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl p-3.5 space-y-1.5">
              <div className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                Suggested filters to loosen:
              </div>
              <ul className="space-y-1 text-xs text-blue-800 dark:text-blue-300 list-disc list-inside">
                {emptyStateSuggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4">
            <Button type="button" variant="primary" size="sm" onClick={onClearAllFilters}>
              Clear all filters
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[680px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#1A202C]/95 backdrop-blur border-b border-slate-200 dark:border-[#262E3D]">
              <tr>
                <th className="py-2.5 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={onToggleSelectAll}
                    aria-label="Select all visible properties"
                    className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="py-2.5 px-3 min-w-[240px]">
                  <SortHeader field="name" label="Property" />
                </th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Environment
                </th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Platform
                </th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Media
                </th>
                <th className="py-2.5 px-3 min-w-[225px]">
                  <SortHeader field="filteredReach" label="Reach (MAU)" />
                </th>
                <th className="py-2.5 px-3 text-right">
                  <SortHeader field="cpmInr" label="CPM (₹)" align="right" />
                </th>
                <th className="py-2.5 px-3 text-right">
                  <SortHeader field="floorCpmInr" label="Floor (₹)" align="right" />
                </th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 min-w-[125px]">
                  Languages
                </th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Confidence
                </th>
                <th className="py-2.5 pr-4 pl-2 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Save
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#232A38] text-xs">
              {loading
                ? Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td colSpan={11} className="py-4 px-4">
                        <div className="h-4 bg-slate-100 dark:bg-[#1E2430] rounded w-full" />
                      </td>
                    </tr>
                  ))
                : items.map((prop) => {
                    const isSelected = selectedIds.includes(prop.id);
                    const isShortlisted = shortlistedIdsSet.has(prop.id);
                    const primaryLang = prop.languages[0] ?? 'Hindi';
                    const extraLangCount = prop.languages.length - 1;

                    return (
                      <tr
                        key={prop.id}
                        onClick={() => onOpenProperty(prop)}
                        className={`cursor-pointer transition-colors hover:bg-blue-50/40 dark:hover:bg-[#1E2430]/70 ${
                          isSelected
                            ? 'bg-blue-50/60 dark:bg-blue-950/30'
                            : 'bg-white dark:bg-[#161B24]'
                        }`}
                      >
                        <td
                          className="py-2.5 pl-4 pr-2 align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggleSelect(prop.id)}
                            aria-label={`Select ${prop.displayLabel}`}
                            className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                          />
                        </td>

                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex items-center gap-2.5">
                            <PropertyLogo
                              propertyId={prop.id}
                              name={prop.displayLabel}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                                <span className="truncate">{prop.displayLabel}</span>
                                {prop.quality.cpmOutlier?.isOutlier && (
                                  <span
                                    title={prop.quality.cpmOutlier.note}
                                    className="text-amber-600 dark:text-amber-400 shrink-0"
                                  >
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
                                {prop.quality.mergedFrom
                                  ? `Merged: web + app`
                                  : prop.contentCategories.slice(0, 3).join(' · ')}
                              </div>
                              {prop.quality.status === 'flagged' && prop.quality.flags.length > 0 && (
                                <div className="text-[10px] text-amber-700 dark:text-amber-400 truncate max-w-[195px]">
                                  {prop.quality.flags[0]}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex flex-wrap gap-1">
                            {prop.environments.map((env) => (
                              <Badge key={env} variant="slate">
                                {env}
                              </Badge>
                            ))}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-middle text-slate-600 dark:text-slate-300">
                          {prop.platforms.join(', ')}
                        </td>

                        <td className="py-2.5 px-3 align-middle text-slate-700 dark:text-slate-300">
                          {prop.mediaTypes.join(', ')}
                        </td>

                        <td className="py-2.5 px-3 align-middle">
                          <MetroReachBar
                            filteredMetros={prop.filteredMetros}
                            filteredReach={prop.filteredReach}
                            totalIndiaReach={prop.totalIndiaReach}
                            top8MetroSharePct={prop.top8MetroSharePct}
                            isModelledIntersection={prop.reachBreakdown.isModelledIntersection}
                          />
                        </td>

                        <td className="py-2.5 px-3 align-middle text-right font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatInr(prop.cpmInr)}
                        </td>

                        <td className="py-2.5 px-3 align-middle text-right font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                          {formatInr(prop.floorCpmInr)}
                        </td>

                        <td
                          className="py-2.5 px-3 align-middle text-slate-700 dark:text-slate-300"
                          title={prop.languages.join(', ')}
                        >
                          <span className="font-medium">{primaryLang}</span>
                          {extraLangCount > 0 && (
                            <span className="ml-1 text-slate-500 dark:text-slate-400">
                              +{extraLangCount}
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 align-middle">
                          <ConfidenceBadge level={prop.quality.overallConfidence} />
                        </td>

                        <td
                          className="py-2.5 pr-4 pl-2 align-middle text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onAddToShortlist([prop.id])}
                            title={isShortlisted ? 'Saved in shortlist' : 'Add to shortlist'}
                            className={`p-1.5 rounded-lg border transition-colors ${
                              isShortlisted
                                ? 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/60 dark:border-blue-800 dark:text-blue-400'
                                : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50 dark:bg-[#1E2430] dark:border-[#2D3648] dark:hover:text-slate-200'
                            }`}
                          >
                            <Bookmark
                              className="w-3.5 h-3.5"
                              fill={isShortlisted ? 'currentColor' : 'none'}
                            />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {totalMatching > 0 && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-[#262E3D] bg-slate-50/40 dark:bg-[#1A202C]/40 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="h-7 px-2 bg-white dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] dark:text-slate-100 rounded-md focus:outline-none focus:border-blue-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span>
              {(page - 1) * limit + 1}–{Math.min(page * limit, totalMatching)} of{' '}
              {totalMatching}
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                className="h-7 px-2"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                className="h-7 px-2"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
