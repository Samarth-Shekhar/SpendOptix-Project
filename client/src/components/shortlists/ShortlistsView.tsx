import React, { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  Calculator,
  Download,
  IndianRupee,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { FilteredInventoryProperty, Shortlist } from '../../types';
import { PropertyLogo } from '../brand/PropertyLogo';
import { Badge, Button, Card, ConfidenceBadge } from '../ui/primitives';
import { exportPropertiesToCsv, formatInr, formatReach } from '../../utils/format';

interface ShortlistsViewProps {
  shortlists: Shortlist[];
  allProperties: FilteredInventoryProperty[];
  onCreateShortlist: (name: string, description: string, propertyIds: string[]) => Promise<void>;
  onUpdateShortlist: (shortlist: Shortlist) => Promise<void>;
  onDeleteShortlist: (id: string) => Promise<void>;
  onSendToBudget: (propertyIds: string[]) => void;
  onOpenProperty: (prop: FilteredInventoryProperty) => void;
}

export const ShortlistsView: React.FC<ShortlistsViewProps> = ({
  shortlists,
  allProperties,
  onCreateShortlist,
  onUpdateShortlist,
  onDeleteShortlist,
  onSendToBudget,
  onOpenProperty,
}) => {
  const [activeId, setActiveId] = useState<string>(shortlists[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const activeShortlist =
    shortlists.find((s) => s.id === activeId) ?? shortlists[0] ?? null;

  const matchedProps = useMemo(() => {
    if (!activeShortlist) return [];
    return activeShortlist.propertyIds
      .map((id) => allProperties.find((p) => p.id === id))
      .filter((p): p is FilteredInventoryProperty => Boolean(p));
  }, [activeShortlist, allProperties]);

  // Dynamically derived summary & winner indicators from existing backend data
  const metrics = useMemo(() => {
    if (matchedProps.length === 0) {
      return {
        combinedGrossReach: 0,
        avgCpm: 0,
        bestReachId: '',
        lowestCpmId: '',
        bestAudienceFitId: '',
        fitScores: {} as Record<string, number>,
      };
    }

    const combinedGrossReach = matchedProps.reduce((s, p) => s + p.totalIndiaReach, 0);
    const avgCpm = Math.round(
      matchedProps.reduce((s, p) => s + p.cpmInr, 0) / matchedProps.length
    );

    const bestReachProp = matchedProps.reduce((best, curr) =>
      curr.totalIndiaReach > best.totalIndiaReach ? curr : best
    );
    const lowestCpmProp = matchedProps.reduce((best, curr) =>
      curr.cpmInr < best.cpmInr ? curr : best
    );

    // Audience Fit Index: average of (Metro share % + Age 25-34 % + Upper-Mid/Premium HHI %)
    const fitScores: Record<string, number> = {};
    let bestFitId = matchedProps[0].id;
    let bestFitScore = -1;

    for (const p of matchedProps) {
      const affluencePct = p.householdIncome.premium.pct + p.householdIncome.upperMiddle.pct;
      const score = Math.round(
        (p.top8MetroSharePct + p.age['25–34'].pct + affluencePct) / 3
      );
      fitScores[p.id] = score;
      if (score > bestFitScore) {
        bestFitScore = score;
        bestFitId = p.id;
      }
    }

    return {
      combinedGrossReach,
      avgCpm,
      bestReachId: bestReachProp.id,
      lowestCpmId: lowestCpmProp.id,
      bestAudienceFitId: bestFitId,
      fitScores,
    };
  }, [matchedProps]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreateShortlist(newName.trim(), newDesc.trim(), []);
    setNewName('');
    setNewDesc('');
    setCreating(false);
  };

  const removePropertyFromActive = async (propId: string) => {
    if (!activeShortlist) return;
    await onUpdateShortlist({
      ...activeShortlist,
      propertyIds: activeShortlist.propertyIds.filter((id) => id !== propId),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Shortlists List */}
      <Card className="lg:col-span-4 p-4 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Saved Shortlists
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCreating((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" /> New
          </Button>
        </div>

        {creating && (
          <form
            onSubmit={handleCreate}
            className="p-3 rounded-lg bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] space-y-2"
          >
            <input
              type="text"
              required
              placeholder="Shortlist name (e.g. Festive CTV)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full h-8 px-2.5 text-xs bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] dark:text-slate-100 rounded-md focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              placeholder="Brief / notes (optional)"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full h-8 px-2.5 text-xs bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] dark:text-slate-100 rounded-md focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-1.5">
              <Button type="button" variant="ghost" size="sm" onClick={() => setCreating(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Create
              </Button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {shortlists.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              No shortlists yet. Save properties from the Explorer table.
            </p>
          ) : (
            shortlists.map((sl) => {
              const active = activeShortlist?.id === sl.id;
              const props = sl.propertyIds
                .map((id) => allProperties.find((p) => p.id === id))
                .filter((p): p is FilteredInventoryProperty => Boolean(p));
              const slGross = props.reduce((s, p) => s + p.totalIndiaReach, 0);
              const slAvgCpm =
                props.length > 0
                  ? Math.round(props.reduce((s, p) => s + p.cpmInr, 0) / props.length)
                  : 0;

              return (
                <div
                  key={sl.id}
                  onClick={() => setActiveId(sl.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                    active
                      ? 'bg-blue-50/70 border-blue-200 dark:bg-blue-950/40 dark:border-blue-800'
                      : 'bg-white border-slate-200 hover:bg-slate-50 dark:bg-[#1A202C] dark:border-[#262E3D] dark:hover:bg-[#1E2430]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Bookmark className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span className="truncate">{sl.name}</span>
                      </div>
                      {sl.description && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {sl.description}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void onDeleteShortlist(sl.id);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Delete shortlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Property logo stack + summary */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex -space-x-1.5">
                      {props.slice(0, 4).map((p) => (
                        <PropertyLogo
                          key={p.id}
                          propertyId={p.id}
                          name={p.displayLabel}
                          size="sm"
                        />
                      ))}
                    </div>
                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                      {props.length} props · {formatReach(slGross)} · {formatInr(slAvgCpm)} avg
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>

      {/* Right: Comparison Matrix */}
      <Card className="lg:col-span-8 p-4 space-y-4">
        {!activeShortlist ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Select or create a shortlist to compare properties side-by-side.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#262E3D]">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {activeShortlist.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Side-by-side comparison across {matchedProps.length} shortlisted properties
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={matchedProps.length === 0}
                  onClick={() => onSendToBudget(matchedProps.map((p) => p.id))}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  Estimate Budget
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={matchedProps.length === 0}
                  onClick={() =>
                    exportPropertiesToCsv(
                      matchedProps,
                      `spendoptix-${activeShortlist.id}.csv`
                    )
                  }
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Shortlist CSV
                </Button>
              </div>
            </div>

            {/* Summary KPI Strip */}
            {matchedProps.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Properties
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {matchedProps.length}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Combined Gross Reach
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                    {formatReach(metrics.combinedGrossReach)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648]">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Average Rate Card CPM
                  </div>
                  <div className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-0.5 tabular-nums">
                    {formatInr(metrics.avgCpm)}
                  </div>
                </div>
              </div>
            )}

            {matchedProps.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                This shortlist is empty. Click the bookmark icon on any row in the Inventory
                Explorer to add properties here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#262E3D] bg-slate-50 dark:bg-[#1A202C]">
                      <th className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-300 w-36">
                        Metric
                      </th>
                      {matchedProps.map((p) => (
                        <th key={p.id} className="py-2.5 px-3 min-w-[175px]">
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <PropertyLogo
                                propertyId={p.id}
                                name={p.displayLabel}
                                size="sm"
                              />
                              <button
                                type="button"
                                onClick={() => onOpenProperty(p)}
                                className="font-semibold text-blue-700 dark:text-blue-400 hover:underline text-left truncate"
                              >
                                {p.displayLabel}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => void removePropertyFromActive(p.id)}
                              className="text-slate-400 hover:text-rose-600 shrink-0"
                              title="Remove from shortlist"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {/* Dynamic Indicators */}
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {p.id === metrics.bestReachId && (
                              <Badge variant="blue">
                                <Award className="w-3 h-3" /> Best Reach
                              </Badge>
                            )}
                            {p.id === metrics.lowestCpmId && (
                              <Badge variant="emerald">
                                <IndianRupee className="w-3 h-3" /> Lowest CPM
                              </Badge>
                            )}
                            {p.id === metrics.bestAudienceFitId && (
                              <Badge variant="amber">
                                <Sparkles className="w-3 h-3" /> Top Urban Fit
                              </Badge>
                            )}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#232A38]">
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Environment
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 text-slate-800 dark:text-slate-200">
                          {p.environments.join(', ')}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Rate Card CPM
                      </td>
                      {matchedProps.map((p) => (
                        <td
                          key={p.id}
                          className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                        >
                          {formatInr(p.cpmInr)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Floor CPM
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 tabular-nums">
                          {formatInr(p.floorCpmInr)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Total India MAU
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 font-semibold tabular-nums">
                          {formatReach(p.totalIndiaReach)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Top 8 Metros Reach
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 tabular-nums">
                          {formatReach(p.top8MetroUsers)} ({p.top8MetroSharePct}%)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Urban Audience Fit Index
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 tabular-nums font-medium">
                          {metrics.fitScores[p.id]} / 100
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Gender (M / F)
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 tabular-nums">
                          {p.gender.male.pct}% / {p.gender.female.pct}%
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Age 25–34
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 tabular-nums">
                          {p.age['25–34'].pct}%
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Premium + Upper-Mid HHI
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 tabular-nums">
                          {p.householdIncome.premium.pct + p.householdIncome.upperMiddle.pct}%
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Languages
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {p.languages.slice(0, 4).map((l) => (
                              <Badge key={l} variant="blue">
                                {l}
                              </Badge>
                            ))}
                            {p.languages.length > 4 && (
                              <Badge variant="slate">+{p.languages.length - 4}</Badge>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-slate-600 dark:text-slate-400">
                        Confidence
                      </td>
                      {matchedProps.map((p) => (
                        <td key={p.id} className="py-2.5 px-3">
                          <ConfidenceBadge level={p.quality.overallConfidence} />
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};
