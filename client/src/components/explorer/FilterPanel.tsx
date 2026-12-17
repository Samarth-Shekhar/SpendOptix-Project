import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Filter,
  RotateCcw,
  Sparkles,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  AFFINITY_SEGMENTS,
  AGE_BANDS,
  CONTENT_CATEGORIES,
  ENVIRONMENTS,
  GENDER_OPTIONS,
  GEOGRAPHIES,
  HOUSEHOLD_INCOME_BANDS,
  LANGUAGES,
  MEDIA_TYPES,
  PLATFORMS,
  TEST_BRIEF_TEXT,
  type InventoryFilterState,
} from '../../types';
import { Button, Card } from '../ui/primitives';
import { MultiSelectDropdown } from '../ui/MultiSelectDropdown';
import { PriceRangePopover } from '../ui/PriceRangePopover';
import { parseBriefToFilters } from '../../utils/format';

interface FilterPanelProps {
  draftFilters: InventoryFilterState;
  appliedFilters: InventoryFilterState;
  onChangeDraft: (next: InventoryFilterState) => void;
  onApply: () => void;
  onApplyImmediate: (next: InventoryFilterState) => void;
  onClearAll: () => void;
  briefComposerTrigger?: number;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  draftFilters,
  appliedFilters,
  onChangeDraft,
  onApply,
  onApplyImmediate,
  onClearAll,
  briefComposerTrigger,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [briefInput, setBriefInput] = useState(TEST_BRIEF_TEXT);
  const [briefFeedback, setBriefFeedback] = useState<string[] | null>(null);

  React.useEffect(() => {
    if (briefComposerTrigger && briefComposerTrigger > 0) {
      setCollapsed(false);
      setBriefOpen(true);
    }
  }, [briefComposerTrigger]);

  const isDirty = JSON.stringify(draftFilters) !== JSON.stringify(appliedFilters);

  const activeFilterCount =
    (draftFilters.platforms.length > 0 ? 1 : 0) +
    (draftFilters.mediaTypes.length > 0 ? 1 : 0) +
    (draftFilters.environments.length > 0 ? 1 : 0) +
    (draftFilters.geographies.length > 0 ? 1 : 0) +
    (draftFilters.contentCategories.length > 0 ? 1 : 0) +
    (draftFilters.languages.length > 0 ? 1 : 0) +
    (draftFilters.floorCpmMin !== null || draftFilters.floorCpmMax !== null ? 1 : 0) +
    (draftFilters.affinities.length > 0 ? 1 : 0) +
    (draftFilters.genders.length > 0 ? 1 : 0) +
    (draftFilters.ages.length > 0 ? 1 : 0) +
    (draftFilters.householdIncomes.length > 0 ? 1 : 0);

  const handleRunTestBrief = () => {
    const next: InventoryFilterState = {
      ...draftFilters,
      search: '',
      platforms: [],
      environments: [],
      contentCategories: [],
      affinities: [],
      householdIncomes: [],
      genders: ['Female'],
      ages: ['25–34'],
      geographies: ['Top 8 metros'],
      languages: ['Hindi', 'English'],
      mediaTypes: ['Video'],
      floorCpmMin: null,
      floorCpmMax: 250,
    };
    setBriefFeedback([
      'Gender: Female',
      'Age: 25–34',
      'Geography: Top 8 metros',
      'Languages: Hindi, English',
      'Media Type: Video',
      'Floor CPM: ≤ ₹250',
    ]);
    onApplyImmediate(next);
  };

  const handleParseBrief = () => {
    const { filters, matchedSummary } = parseBriefToFilters(briefInput, draftFilters);
    setBriefFeedback(matchedSummary);
    onApplyImmediate(filters);
    setBriefOpen(false);
  };

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  const pushArrayChips = (
    field: keyof InventoryFilterState,
    prefix: string,
    values: string[]
  ) => {
    values.forEach((v) => {
      activeChips.push({
        key: `${String(field)}-${v}`,
        label: `${prefix}: ${v}`,
        onRemove: () => {
          const next = {
            ...appliedFilters,
            [field]: (appliedFilters[field] as string[]).filter((x) => x !== v),
          };
          onApplyImmediate(next);
        },
      });
    });
  };

  pushArrayChips('platforms', 'Platform', appliedFilters.platforms);
  pushArrayChips('mediaTypes', 'Media', appliedFilters.mediaTypes);
  pushArrayChips('environments', 'Env', appliedFilters.environments);
  pushArrayChips('geographies', 'Geo', appliedFilters.geographies);
  pushArrayChips('contentCategories', 'Category', appliedFilters.contentCategories);
  pushArrayChips('languages', 'Language', appliedFilters.languages);
  if (appliedFilters.floorCpmMin !== null || appliedFilters.floorCpmMax !== null) {
    activeChips.push({
      key: 'floor-cpm',
      label:
        appliedFilters.floorCpmMin !== null && appliedFilters.floorCpmMax !== null
          ? `Floor CPM: ₹${appliedFilters.floorCpmMin}–₹${appliedFilters.floorCpmMax}`
          : appliedFilters.floorCpmMax !== null
          ? `Floor CPM: ≤ ₹${appliedFilters.floorCpmMax}`
          : `Floor CPM: ≥ ₹${appliedFilters.floorCpmMin}`,
      onRemove: () =>
        onApplyImmediate({ ...appliedFilters, floorCpmMin: null, floorCpmMax: null }),
    });
  }
  pushArrayChips('affinities', 'Affinity', appliedFilters.affinities);
  pushArrayChips('genders', 'Gender', appliedFilters.genders);
  pushArrayChips('ages', 'Age', appliedFilters.ages);
  pushArrayChips('householdIncomes', 'Income', appliedFilters.householdIncomes);

  const isTestBriefActive =
    appliedFilters.genders.includes('Female') &&
    appliedFilters.ages.includes('25–34') &&
    appliedFilters.geographies.includes('Top 8 metros') &&
    appliedFilters.languages.includes('Hindi') &&
    appliedFilters.languages.includes('English') &&
    appliedFilters.mediaTypes.includes('Video') &&
    appliedFilters.floorCpmMax === 250;

  const isStrictOttCtvActive =
    appliedFilters.environments.length === 2 &&
    appliedFilters.environments.includes('OTT') &&
    appliedFilters.environments.includes('CTV');

  const toggleStrictOttCtv = () => {
    const nextEnvs = isStrictOttCtvActive ? [] : ['OTT', 'CTV'];
    onApplyImmediate({ ...appliedFilters, environments: nextEnvs });
  };

  return (
    <Card className="p-4 space-y-3">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Inventory &amp; Audience Filters</span>
            {collapsed ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-blue-600 text-white">
              {activeFilterCount} active
            </span>
          )}
          <span className="hidden xl:inline text-[11px] text-slate-400 dark:text-slate-500">
            OR within filter · AND across groups
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRunTestBrief}
            className="border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950"
            title={TEST_BRIEF_TEXT}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Test Brief: Women 25–34 Metros Video &lt;₹250
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setCollapsed(false);
              setBriefOpen((v) => !v);
            }}
          >
            <Wand2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            Paste a Brief
          </Button>
        </div>
      </div>

      {!collapsed && (
        <div className="pt-2.5 border-t border-slate-100 dark:border-[#232A38] space-y-2.5">
          {/* Paste a Brief Drawer */}
          {briefOpen && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Paste a media brief to auto-map filters
                </span>
                <button
                  type="button"
                  onClick={() => setBriefOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={briefInput}
                onChange={(e) => setBriefInput(e.target.value)}
                placeholder="e.g. Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM."
                className="w-full p-2 text-xs bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] rounded-lg focus:outline-none focus:border-blue-500 dark:text-slate-100"
              />
              <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setBriefOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={handleParseBrief}>
                  Map &amp; Apply Filters
                </Button>
              </div>
            </div>
          )}

          {/* Row 1: Inventory Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 w-20 shrink-0">
              Inventory
            </span>
            <MultiSelectDropdown
              label="Platform"
              options={PLATFORMS.map((v) => ({ value: v, label: v }))}
              selected={draftFilters.platforms}
              onChange={(platforms) => onChangeDraft({ ...draftFilters, platforms })}
            />
            <MultiSelectDropdown
              label="Media type"
              options={MEDIA_TYPES.map((v) => ({ value: v, label: v }))}
              selected={draftFilters.mediaTypes}
              onChange={(mediaTypes) => onChangeDraft({ ...draftFilters, mediaTypes })}
            />
            <MultiSelectDropdown
              label="Environment"
              options={ENVIRONMENTS.map((v) => ({ value: v, label: v }))}
              selected={draftFilters.environments}
              onChange={(environments) => onChangeDraft({ ...draftFilters, environments })}
            />
            <MultiSelectDropdown
              label="Geography"
              options={GEOGRAPHIES.map((v) => ({ value: v, label: v }))}
              selected={draftFilters.geographies}
              onChange={(geographies) => onChangeDraft({ ...draftFilters, geographies })}
            />
            <MultiSelectDropdown
              label="Content category"
              options={CONTENT_CATEGORIES.map((v) => ({ value: v, label: v }))}
              selected={draftFilters.contentCategories}
              onChange={(contentCategories) =>
                onChangeDraft({ ...draftFilters, contentCategories })
              }
            />
            <MultiSelectDropdown
              label="Language"
              options={LANGUAGES.map((v) => ({ value: v, label: v }))}
              selected={draftFilters.languages}
              onChange={(languages) => onChangeDraft({ ...draftFilters, languages })}
            />
            <PriceRangePopover
              min={draftFilters.floorCpmMin}
              max={draftFilters.floorCpmMax}
              onChange={(floorCpmMin, floorCpmMax) =>
                onChangeDraft({ ...draftFilters, floorCpmMin, floorCpmMax })
              }
            />
          </div>

          {/* Row 2: Audience Filters + Apply / Clear */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 w-20 shrink-0">
                <Users className="w-3 h-3" /> Audience
              </span>
              <MultiSelectDropdown
                label="Affinity"
                options={AFFINITY_SEGMENTS.map((v) => ({ value: v, label: v }))}
                selected={draftFilters.affinities}
                onChange={(affinities) => onChangeDraft({ ...draftFilters, affinities })}
              />
              <MultiSelectDropdown
                label="Gender"
                options={GENDER_OPTIONS.map((v) => ({ value: v, label: v }))}
                selected={draftFilters.genders}
                onChange={(genders) => onChangeDraft({ ...draftFilters, genders })}
              />
              <MultiSelectDropdown
                label="Age"
                options={AGE_BANDS.map((v) => ({ value: v, label: v }))}
                selected={draftFilters.ages}
                onChange={(ages) => onChangeDraft({ ...draftFilters, ages })}
              />
              <MultiSelectDropdown
                label="Household income"
                options={HOUSEHOLD_INCOME_BANDS.map((b) => ({
                  value: b.label,
                  label: b.label,
                  sublabel: b.range,
                }))}
                selected={draftFilters.householdIncomes}
                onChange={(householdIncomes) =>
                  onChangeDraft({ ...draftFilters, householdIncomes })
                }
              />
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <label className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 mr-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftFilters.includeFlagged}
                  onChange={(e) =>
                    onApplyImmediate({ ...draftFilters, includeFlagged: e.target.checked })
                  }
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                Include flagged
              </label>
              <Button type="button" variant="ghost" size="sm" onClick={onClearAll}>
                <RotateCcw className="w-3.5 h-3.5" />
                Clear all
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={onApply}
                className={isDirty ? 'ring-2 ring-blue-500/30' : ''}
              >
                <Check className="w-3.5 h-3.5" />
                {isDirty ? 'Apply Changes' : 'Apply'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-[#232A38]">
          <span className="text-[11px] font-medium text-slate-400 mr-1">Active:</span>
          {activeChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/80"
            >
              {chip.label}
              <button
                type="button"
                onClick={chip.onRemove}
                className="hover:text-blue-950 dark:hover:text-white"
                aria-label={`Remove ${chip.label}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {briefFeedback && (
            <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70 px-2 py-0.5 rounded-md ml-auto">
              Brief mapped ({briefFeedback.length} criteria)
            </span>
          )}
        </div>
      )}

      {/* Transparent "Premium Video" Interpretation Note when Test Brief is active */}
      {isTestBriefActive && (
        <div className="p-2.5 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-900 dark:text-blue-200">
          <div>
            <strong>&ldquo;Premium video&rdquo; interpretation:</strong> Not a standalone CSV column — mapped to{' '}
            <code className="px-1 py-0.5 bg-white/80 dark:bg-[#161B24] rounded border border-blue-200 dark:border-blue-800">
              Media Type: Video
            </code>{' '}
            (includes OTT/CTV streaming + Web outstream video). Toggle to narrow strictly to OTT &amp; CTV in-stream environments.
          </div>
          <Button
            type="button"
            size="sm"
            variant={isStrictOttCtvActive ? 'primary' : 'outline'}
            onClick={toggleStrictOttCtv}
            className="h-7 text-[11px] shrink-0"
          >
            {isStrictOttCtvActive ? 'Showing OTT + CTV Only ✓' : 'Restrict to OTT & CTV Only'}
          </Button>
        </div>
      )}
    </Card>
  );
};
