import type {
  BudgetEstimateRequest,
  BudgetEstimateResponse,
  DataQualityReport,
  FilteredInventoryProperty,
  InventoryFilterState,
  InventoryQueryResponse,
  Shortlist,
  SortDirection,
  SortField,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

function buildFilterParams(filters: InventoryFilterState): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.platforms.length) params.set('platforms', filters.platforms.join(','));
  if (filters.mediaTypes.length) params.set('mediaTypes', filters.mediaTypes.join(','));
  if (filters.environments.length) params.set('environments', filters.environments.join(','));
  if (filters.geographies.length) params.set('geographies', filters.geographies.join(','));
  if (filters.contentCategories.length)
    params.set('contentCategories', filters.contentCategories.join(','));
  if (filters.languages.length) params.set('languages', filters.languages.join(','));
  if (filters.floorCpmMin !== null) params.set('floorCpmMin', String(filters.floorCpmMin));
  if (filters.floorCpmMax !== null) params.set('floorCpmMax', String(filters.floorCpmMax));
  if (filters.affinities.length) params.set('affinities', filters.affinities.join(','));
  if (filters.genders.length) params.set('genders', filters.genders.join(','));
  if (filters.ages.length) params.set('ages', filters.ages.join(','));
  if (filters.householdIncomes.length)
    params.set('householdIncomes', filters.householdIncomes.join(','));
  params.set('includeFlagged', String(filters.includeFlagged));
  params.set('includeExcluded', String(filters.includeExcluded));
  return params;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getFiltersMetadata() {
    return fetchJson<{
      platforms: string[];
      mediaTypes: string[];
      environments: string[];
      geographies: string[];
      contentCategories: string[];
      languages: string[];
      affinities: string[];
      genders: string[];
      ages: string[];
      householdIncomes: Array<{ key: string; label: string; range: string }>;
      priceRange: { minFloorCpm: number; maxFloorCpm: number; minCpm: number; maxCpm: number };
    }>(`${API_BASE}/filters`);
  },

  getInventory(
    filters: InventoryFilterState,
    options: { sortBy: SortField; sortDir: SortDirection; page: number; limit: number }
  ) {
    const params = buildFilterParams(filters);
    params.set('sortBy', options.sortBy);
    params.set('sortDir', options.sortDir);
    params.set('page', String(options.page));
    params.set('limit', String(options.limit));
    return fetchJson<InventoryQueryResponse>(`${API_BASE}/inventory?${params.toString()}`);
  },

  getInventoryById(id: string, filters: InventoryFilterState) {
    const params = buildFilterParams(filters);
    return fetchJson<FilteredInventoryProperty>(`${API_BASE}/inventory/${id}?${params.toString()}`);
  },

  getAnalyticsOverview(filters: InventoryFilterState) {
    const params = buildFilterParams(filters);
    return fetchJson<{
      kpis: {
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
      overlapDisclaimer: string;
    }>(`${API_BASE}/analytics/overview?${params.toString()}`);
  },

  getAnalyticsMetros(filters: InventoryFilterState) {
    const params = buildFilterParams(filters);
    return fetchJson<{
      metros: Array<{
        key: string;
        metro: string;
        color: string;
        grossUsers: number;
        sharePct: number;
        propertyCount: number;
      }>;
      totalMetroGross: number;
      matchingProperties: number;
      note: string;
    }>(`${API_BASE}/analytics/metros?${params.toString()}`);
  },

  getAnalyticsReach(filters: InventoryFilterState) {
    const params = buildFilterParams(filters);
    return fetchJson<{
      matchingProperties: number;
      grossIndiaReach: number;
      grossFilteredReach: number;
      estimatedDeduplicatedReach: number;
      isModelledIntersection: boolean;
      topProperties: Array<{
        id: string;
        name: string;
        environments: string[];
        totalIndiaReach: number;
        filteredReach: number;
        filteredReachPct: number;
        confidence: string;
        assumptionNote: string;
      }>;
      methodologyNote: string;
    }>(`${API_BASE}/analytics/reach?${params.toString()}`);
  },

  getDataQuality() {
    return fetchJson<DataQualityReport>(`${API_BASE}/data-quality`);
  },

  getShortlists() {
    return fetchJson<{ items: Shortlist[] }>(`${API_BASE}/shortlists`);
  },

  saveShortlist(payload: { id?: string; name: string; description?: string; propertyIds: string[] }) {
    return fetchJson<Shortlist>(`${API_BASE}/shortlists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  deleteShortlist(id: string) {
    return fetchJson<{ deleted: boolean; id: string }>(`${API_BASE}/shortlists/${id}`, {
      method: 'DELETE',
    });
  },

  estimateBudget(payload: BudgetEstimateRequest) {
    return fetchJson<BudgetEstimateResponse>(`${API_BASE}/budget/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },
};

