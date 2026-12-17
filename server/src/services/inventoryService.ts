import type {
  AgeBandKey,
  FilteredInventoryProperty,
  IncomeBandKey,
  InventoryFilterState,
  InventoryProperty,
  InventoryQueryResponse,
  MetroKey,
  SortDirection,
  SortField,
} from '../../../shared/types/inventory.js';
import { HOUSEHOLD_INCOME_BANDS, TOP_8_METROS } from '../../../shared/constants/filters.js';

export const DEFAULT_FILTER_STATE: InventoryFilterState = {
  search: '',
  platforms: [],
  mediaTypes: [],
  environments: [],
  geographies: [],
  contentCategories: [],
  languages: [],
  floorCpmMin: null,
  floorCpmMax: null,
  affinities: [],
  genders: [],
  ages: [],
  householdIncomes: [],
  includeFlagged: true,
  includeExcluded: false,
};

// Approximate state-level reach share of India digital population for state-only geo filters
const STATE_SHARE_FALLBACK: Record<string, number> = {
  Maharashtra: 0.16,
  'Delhi NCR': 0.12,
  Karnataka: 0.09,
  'Tamil Nadu': 0.1,
  Telangana: 0.07,
  'Andhra Pradesh': 0.07,
  'West Bengal': 0.08,
  Gujarat: 0.08,
  'Uttar Pradesh': 0.14,
  Rajasthan: 0.06,
  Kerala: 0.05,
  Punjab: 0.04,
};

function matchesOr(selected: string[], propertyValues: string[]): boolean {
  if (selected.length === 0) return true;
  const set = new Set(propertyValues.map((v) => v.toLowerCase()));
  return selected.some((s) => set.has(s.toLowerCase()));
}

function getIncomeKey(labelOrKey: string): IncomeBandKey | undefined {
  const lower = labelOrKey.toLowerCase();
  const match = HOUSEHOLD_INCOME_BANDS.find(
    (b) => b.key.toLowerCase() === lower || b.label.toLowerCase() === lower
  );
  return match?.key;
}

/**
 * Evaluates whether a property matches all active AND filter groups,
 * and calculates its modelled reach within the active filters.
 */
export function evaluatePropertyAgainstFilters(
  prop: InventoryProperty,
  filters: InventoryFilterState
): FilteredInventoryProperty | null {
  // Quality visibility check
  if (!filters.includeExcluded && prop.quality.status === 'excluded') return null;
  if (!filters.includeFlagged && prop.quality.status === 'flagged') return null;

  // Global text search
  if (filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    const haystack = [
      prop.name,
      prop.displayLabel,
      prop.subtitle ?? '',
      ...prop.sources.map((s) => s.property_name),
      ...prop.languages,
      ...prop.contentCategories,
    ]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(q)) return null;
  }

  // Inventory filters (OR within each group, AND across groups)
  if (!matchesOr(filters.platforms, prop.platforms)) return null;
  if (!matchesOr(filters.mediaTypes, prop.mediaTypes)) return null;
  if (!matchesOr(filters.environments, prop.environments)) return null;
  if (!matchesOr(filters.geographies, prop.geographies)) return null;
  if (!matchesOr(filters.contentCategories, prop.contentCategories)) return null;
  if (!matchesOr(filters.languages, prop.languages)) return null;

  if (filters.floorCpmMin !== null && prop.floorCpmInr < filters.floorCpmMin) return null;
  if (filters.floorCpmMax !== null && prop.floorCpmInr > filters.floorCpmMax) return null;

  // Audience filters
  if (!matchesOr(filters.affinities, prop.affinities)) return null;

  // Gender multiplier
  let genderMultiplier = 1;
  if (filters.genders.length > 0) {
    let pctSum = 0;
    for (const g of filters.genders) {
      const key = g.toLowerCase() as 'male' | 'female' | 'unknown';
      if (prop.gender[key]) {
        pctSum += prop.gender[key].pct;
      }
    }
    if (pctSum <= 0) return null;
    genderMultiplier = pctSum / 100;
  }

  // Age multiplier
  let ageMultiplier = 1;
  if (filters.ages.length > 0) {
    let pctSum = 0;
    for (const a of filters.ages) {
      const normalized = a.replace('-', '–') as AgeBandKey;
      if (prop.age[normalized]) {
        pctSum += prop.age[normalized].pct;
      }
    }
    if (pctSum <= 0) return null;
    ageMultiplier = pctSum / 100;
  }

  // Household income multiplier
  let incomeMultiplier = 1;
  if (filters.householdIncomes.length > 0) {
    let pctSum = 0;
    for (const inc of filters.householdIncomes) {
      const key = getIncomeKey(inc);
      if (key && prop.householdIncome[key]) {
        pctSum += prop.householdIncome[key].pct;
      }
    }
    if (pctSum <= 0) return null;
    incomeMultiplier = pctSum / 100;
  }

  // Geography multiplier
  let geoMultiplier = 1;
  if (filters.geographies.length > 0) {
    const hasNational = filters.geographies.some((g) => g.toLowerCase() === 'national');
    const hasTop8 = filters.geographies.some((g) => g.toLowerCase() === 'top 8 metros');
    if (hasNational) {
      geoMultiplier = 1;
    } else if (hasTop8) {
      geoMultiplier = prop.top8MetroSharePct / 100;
    } else {
      // Specific states selected: combine matching state shares (capped at 1.0)
      const matchingStates = filters.geographies.filter((g) =>
        prop.geographies.some((pg) => pg.toLowerCase() === g.toLowerCase())
      );
      const stateShare = matchingStates.reduce(
        (sum, st) => sum + (STATE_SHARE_FALLBACK[st] ?? 0.08),
        0
      );
      geoMultiplier = Math.min(1, Math.max(0.05, stateShare));
    }
  }

  // Combined modelled reach (never zero for live properties)
  const audienceFactorCount =
    (filters.geographies.length > 0 && !filters.geographies.includes('National') ? 1 : 0) +
    (filters.genders.length > 0 ? 1 : 0) +
    (filters.ages.length > 0 ? 1 : 0) +
    (filters.householdIncomes.length > 0 ? 1 : 0);

  const combinedMultiplier =
    geoMultiplier * genderMultiplier * ageMultiplier * incomeMultiplier;
  const rawFilteredReach = prop.totalIndiaReach * combinedMultiplier;
  const filteredReach = Math.max(1, Math.round(rawFilteredReach));
  const filteredReachPct = Number(
    ((filteredReach / Math.max(1, prop.totalIndiaReach)) * 100).toFixed(1)
  );

  // Scale metro bars by audience multipliers (without double-applying geoMultiplier)
  const audienceOnlyMultiplier = genderMultiplier * ageMultiplier * incomeMultiplier;
  const filteredMetros = {} as Record<MetroKey, number>;
  for (const m of TOP_8_METROS) {
    filteredMetros[m.key] = Math.max(
      1,
      Math.round(prop.metros[m.key].users * audienceOnlyMultiplier)
    );
  }

  const isModelledIntersection = audienceFactorCount >= 2;
  const assumptionNote = isModelledIntersection
    ? `Modelled estimate: assumes conditional independence across ${audienceFactorCount} demographic/geo splits (${Math.round(
        geoMultiplier * 100
      )}% geo × ${Math.round(genderMultiplier * 100)}% gender × ${Math.round(
        ageMultiplier * 100
      )}% age × ${Math.round(incomeMultiplier * 100)}% income).`
    : audienceFactorCount === 1
    ? 'Derived directly from single-dimension estimated split.'
    : 'Total India monthly active users (no demographic/geo narrowing applied).';

  return {
    ...prop,
    filteredReach,
    filteredReachPct,
    filteredMetros,
    reachBreakdown: {
      baseReach: prop.totalIndiaReach,
      geoMultiplier,
      genderMultiplier,
      ageMultiplier,
      incomeMultiplier,
      isModelledIntersection,
      assumptionNote,
    },
  };
}

export function countActiveFilters(filters: InventoryFilterState): number {
  let count = 0;
  if (filters.search.trim()) count++;
  if (filters.platforms.length) count++;
  if (filters.mediaTypes.length) count++;
  if (filters.environments.length) count++;
  if (filters.geographies.length) count++;
  if (filters.contentCategories.length) count++;
  if (filters.languages.length) count++;
  if (filters.floorCpmMin !== null || filters.floorCpmMax !== null) count++;
  if (filters.affinities.length) count++;
  if (filters.genders.length) count++;
  if (filters.ages.length) count++;
  if (filters.householdIncomes.length) count++;
  return count;
}

function generateEmptyStateSuggestions(
  allProperties: InventoryProperty[],
  filters: InventoryFilterState
): string[] {
  const suggestions: string[] = [];

  const candidateLoosening: Array<{ label: string; patch: Partial<InventoryFilterState> }> = [
    { label: 'Floor CPM range', patch: { floorCpmMin: null, floorCpmMax: null } },
    { label: 'Languages filter', patch: { languages: [] } },
    { label: 'Content Categories filter', patch: { contentCategories: [] } },
    { label: 'Affinity filter', patch: { affinities: [] } },
    { label: 'Platform filter', patch: { platforms: [] } },
    { label: 'Environment filter', patch: { environments: [] } },
    { label: 'Media Type filter', patch: { mediaTypes: [] } },
    { label: 'Geography filter', patch: { geographies: [] } },
    { label: 'Search query', patch: { search: '' } },
    { label: 'Household Income filter', patch: { householdIncomes: [] } },
    { label: 'Age filter', patch: { ages: [] } },
    { label: 'Gender filter', patch: { genders: [] } },
  ];

  for (const cand of candidateLoosening) {
    // Only suggest filters that are currently active
    const testFilters: InventoryFilterState = { ...filters, ...cand.patch };
    if (countActiveFilters(testFilters) === countActiveFilters(filters)) continue;

    const matches = allProperties.filter(
      (p) => evaluatePropertyAgainstFilters(p, testFilters) !== null
    ).length;

    if (matches > 0) {
      suggestions.push(`Loosening or clearing ${cand.label} unlocks ${matches} matching propert${matches === 1 ? 'y' : 'ies'}.`);
    }
  }

  if (suggestions.length === 0) {
    suggestions.push(
      'Multiple strict filters are combined (AND logic). Try clearing Floor CPM cap or Language/Platform selections to broaden inventory.'
    );
  }

  return suggestions.slice(0, 4);
}

export function queryInventory(
  allProperties: InventoryProperty[],
  filters: InventoryFilterState,
  options: {
    sortBy?: SortField;
    sortDir?: SortDirection;
    page?: number;
    limit?: number;
  } = {}
): InventoryQueryResponse {
  const sortBy = options.sortBy ?? 'filteredReach';
  const sortDir = options.sortDir ?? 'desc';
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.max(1, Math.min(200, options.limit ?? 50));

  const totalLiveProperties = allProperties.filter(
    (p) => p.quality.status !== 'excluded'
  ).length;

  const matched = allProperties
    .map((p) => evaluatePropertyAgainstFilters(p, filters))
    .filter((p): p is FilteredInventoryProperty => p !== null);

  // Sort
  matched.sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case 'name':
        cmp = a.displayLabel.localeCompare(b.displayLabel);
        break;
      case 'filteredReach':
        cmp = a.filteredReach - b.filteredReach;
        break;
      case 'totalIndiaReach':
        cmp = a.totalIndiaReach - b.totalIndiaReach;
        break;
      case 'top8MetroUsers':
        cmp = a.top8MetroUsers - b.top8MetroUsers;
        break;
      case 'cpmInr':
        cmp = a.cpmInr - b.cpmInr;
        break;
      case 'floorCpmInr':
        cmp = a.floorCpmInr - b.floorCpmInr;
        break;
      case 'femalePct':
        cmp = a.gender.female.pct - b.gender.female.pct;
        break;
      case 'malePct':
        cmp = a.gender.male.pct - b.gender.male.pct;
        break;
      case 'age25_34Pct':
        cmp = a.age['25–34'].pct - b.age['25–34'].pct;
        break;
      case 'premiumIncomePct':
        cmp = a.householdIncome.premium.pct - b.householdIncome.premium.pct;
        break;
      default:
        cmp = a.filteredReach - b.filteredReach;
    }
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const totalMatching = matched.length;
  const totalPages = Math.max(1, Math.ceil(totalMatching / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const items = matched.slice(start, start + limit);

  const avgCpmInr =
    totalMatching > 0
      ? Math.round(matched.reduce((sum, p) => sum + p.cpmInr, 0) / totalMatching)
      : 0;
  const avgFloorCpmInr =
    totalMatching > 0
      ? Math.round(matched.reduce((sum, p) => sum + p.floorCpmInr, 0) / totalMatching)
      : 0;

  const combinedGrossFilteredReach = matched.reduce((sum, p) => sum + p.filteredReach, 0);
  const combinedGrossIndiaReach = matched.reduce((sum, p) => sum + p.totalIndiaReach, 0);

  const emptyStateSuggestions =
    totalMatching === 0 ? generateEmptyStateSuggestions(allProperties, filters) : [];

  return {
    items,
    totalMatching,
    totalLiveProperties,
    page: safePage,
    limit,
    totalPages,
    summary: {
      avgCpmInr,
      avgFloorCpmInr,
      combinedGrossFilteredReach,
      combinedGrossIndiaReach,
      overlapWarning:
        'Combined reach is gross across selected properties and may contain multi-platform audience overlap; do not treat as deduplicated unique reach.',
      activeFilterCount: countActiveFilters(filters),
    },
    emptyStateSuggestions,
  };
}

