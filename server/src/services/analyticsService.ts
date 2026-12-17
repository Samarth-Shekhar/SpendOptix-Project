import type { InventoryFilterState, InventoryProperty, MetroKey } from '../../../shared/types/inventory.js';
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
  TOP_8_METROS,
} from '../../../shared/constants/filters.js';
import { evaluatePropertyAgainstFilters } from './inventoryService.js';

export function getFilterMetadata(allProperties: InventoryProperty[]) {
  const live = allProperties.filter((p) => p.quality.status !== 'excluded');
  const floorCpms = live.map((p) => p.floorCpmInr);
  const cpms = live.map((p) => p.cpmInr);

  return {
    platforms: [...PLATFORMS],
    mediaTypes: [...MEDIA_TYPES],
    environments: [...ENVIRONMENTS],
    geographies: [...GEOGRAPHIES],
    contentCategories: [...CONTENT_CATEGORIES],
    languages: [...LANGUAGES],
    affinities: [...AFFINITY_SEGMENTS],
    genders: [...GENDER_OPTIONS],
    ages: [...AGE_BANDS],
    householdIncomes: HOUSEHOLD_INCOME_BANDS.map((b) => ({
      key: b.key,
      label: b.label,
      range: b.range,
    })),
    priceRange: {
      minFloorCpm: Math.min(...floorCpms),
      maxFloorCpm: Math.max(...floorCpms),
      minCpm: Math.min(...cpms),
      maxCpm: Math.max(...cpms),
    },
  };
}

export function getOverviewAnalytics(
  allProperties: InventoryProperty[],
  filters: InventoryFilterState
) {
  const live = allProperties.filter((p) => p.quality.status !== 'excluded');
  const matched = live
    .map((p) => evaluatePropertyAgainstFilters(p, filters))
    .filter((p): p is NonNullable<typeof p> => p !== null);

  const uniquePlatforms = new Set<string>();
  matched.forEach((p) => p.platforms.forEach((pl) => uniquePlatforms.add(pl)));

  const totalLivePlatforms = new Set<string>();
  live.forEach((p) => p.platforms.forEach((pl) => totalLivePlatforms.add(pl)));

  const avgCpm =
    matched.length > 0
      ? Math.round(matched.reduce((s, p) => s + p.cpmInr, 0) / matched.length)
      : 0;

  const avgFloorCpm =
    matched.length > 0
      ? Math.round(matched.reduce((s, p) => s + p.floorCpmInr, 0) / matched.length)
      : 0;

  const grossFilteredReach = matched.reduce((s, p) => s + p.filteredReach, 0);
  const grossIndiaReach = matched.reduce((s, p) => s + p.totalIndiaReach, 0);

  // Environment breakdown for Analytics page
  const byEnvironment = ENVIRONMENTS.map((env) => {
    const props = matched.filter((p) => p.environments.includes(env));
    return {
      environment: env,
      count: props.length,
      grossReach: props.reduce((s, p) => s + p.filteredReach, 0),
      avgCpm:
        props.length > 0
          ? Math.round(props.reduce((s, p) => s + p.cpmInr, 0) / props.length)
          : 0,
    };
  });

  // Language coverage breakdown
  const byLanguage = LANGUAGES.map((lang) => {
    const props = matched.filter((p) => p.languages.includes(lang));
    return {
      language: lang,
      count: props.length,
      grossReach: props.reduce((s, p) => s + p.filteredReach, 0),
    };
  }).filter((l) => l.count > 0);

  return {
    kpis: {
      totalInventoryProperties: live.length,
      matchingProperties: matched.length,
      totalIndiaMonthlyReachGross: live.reduce((s, p) => s + p.totalIndiaReach, 0),
      matchingFilteredReachGross: grossFilteredReach,
      matchingIndiaReachGross: grossIndiaReach,
      averageCpmInr: avgCpm,
      averageFloorCpmInr: avgFloorCpm,
      availablePlatformsCount:
        matched.length > 0 ? uniquePlatforms.size : totalLivePlatforms.size,
      availablePlatforms:
        matched.length > 0 ? [...uniquePlatforms] : [...totalLivePlatforms],
    },
    byEnvironment,
    byLanguage,
    overlapDisclaimer:
      'Gross monthly reach figures sum individual property MAUs and include cross-property audience overlap.',
  };
}

export function getMetroAnalytics(
  allProperties: InventoryProperty[],
  filters: InventoryFilterState
) {
  const matched = allProperties
    .map((p) => evaluatePropertyAgainstFilters(p, filters))
    .filter((p): p is NonNullable<typeof p> => p !== null);

  const metroTotals = TOP_8_METROS.map((m) => {
    const grossUsers = matched.reduce((sum, p) => sum + p.filteredMetros[m.key as MetroKey], 0);
    return {
      key: m.key,
      metro: m.label,
      color: m.color,
      grossUsers,
      propertyCount: matched.filter((p) => p.geographies.includes('Top 8 metros')).length,
    };
  });

  const totalMetroGross = metroTotals.reduce((s, m) => s + m.grossUsers, 0);

  return {
    metros: metroTotals.map((m) => ({
      ...m,
      sharePct:
        totalMetroGross > 0 ? Number(((m.grossUsers / totalMetroGross) * 100).toFixed(1)) : 0,
    })),
    totalMetroGross,
    matchingProperties: matched.length,
    note: 'Metro totals represent gross estimated reach across matching properties; users active on multiple platforms are counted per property.',
  };
}

export function getReachAnalytics(
  allProperties: InventoryProperty[],
  filters: InventoryFilterState
) {
  const matched = allProperties
    .map((p) => evaluatePropertyAgainstFilters(p, filters))
    .filter((p): p is NonNullable<typeof p> => p !== null);

  const grossFilteredReach = matched.reduce((s, p) => s + p.filteredReach, 0);
  const grossIndiaReach = matched.reduce((s, p) => s + p.totalIndiaReach, 0);

  // Conservative deduplicated reach estimate across properties:
  // Largest single property reach <= deduplicated reach <= min(India digital cap 750M, 0.72 * gross)
  const maxSingleReach = matched.reduce((max, p) => Math.max(max, p.filteredReach), 0);
  const estimatedDeduplicatedReach =
    matched.length <= 1
      ? maxSingleReach
      : Math.min(
          750_000_000,
          Math.round(maxSingleReach + (grossFilteredReach - maxSingleReach) * 0.45)
        );

  return {
    matchingProperties: matched.length,
    grossIndiaReach,
    grossFilteredReach,
    estimatedDeduplicatedReach,
    isModelledIntersection: matched.some((m) => m.reachBreakdown.isModelledIntersection),
    topProperties: matched
      .slice()
      .sort((a, b) => b.filteredReach - a.filteredReach)
      .slice(0, 8)
      .map((p) => ({
        id: p.id,
        name: p.displayLabel,
        environments: p.environments,
        totalIndiaReach: p.totalIndiaReach,
        filteredReach: p.filteredReach,
        filteredReachPct: p.filteredReachPct,
        confidence: p.quality.overallConfidence,
        assumptionNote: p.reachBreakdown.assumptionNote,
      })),
    methodologyNote:
      'Combined filtered reach across properties is shown as Gross Reach alongside an indicative deduplicated range (assuming ~55% cross-property overlap among incremental properties).',
  };
}

