export type Platform = 'Android' | 'iOS' | 'Web' | 'CTV / Smart TV';
export type MediaType = 'Display' | 'Video';
export type Environment = 'App' | 'OTT' | 'CTV' | 'Web/mWeb';
export type ConfidenceLevel = 'High' | 'Medium' | 'Low';
export type DataStatus = 'known' | 'estimated';

export type GenderKey = 'male' | 'female' | 'unknown';
export type AgeBandKey = '18–24' | '25–34' | '35–44' | '45–54' | '55+';
export type IncomeBandKey = 'premium' | 'upperMiddle' | 'middle' | 'lowerMiddle' | 'value';
export type MetroKey =
  | 'mumbai'
  | 'delhiNcr'
  | 'bengaluru'
  | 'hyderabad'
  | 'chennai'
  | 'pune'
  | 'kolkata'
  | 'ahmedabad';

export interface OriginalCsvRow {
  rowNumber: number;
  property_name: string;
  type: 'OTT' | 'CTV' | 'App' | 'Web';
  cpm_inr: number;
  monthly_users: number;
}

export interface SplitMetric {
  pct: number; // integer or 1-decimal percentage; group sums to exactly 100
  users: number; // integer users; group sums to totalIndiaReach
}

export interface FieldProvenance {
  status: DataStatus;
  method: string;
  confidence: ConfidenceLevel;
  sourceNote?: string;
}

export type ProvenanceField =
  | 'identity'
  | 'platforms'
  | 'mediaTypes'
  | 'environments'
  | 'geography'
  | 'contentCategories'
  | 'languages'
  | 'cpm'
  | 'floorCpm'
  | 'totalReach'
  | 'gender'
  | 'age'
  | 'householdIncome'
  | 'affinities'
  | 'metroShare';

export interface PropertyQualityMeta {
  status: 'live' | 'flagged' | 'excluded';
  overallConfidence: ConfidenceLevel;
  flags: string[];
  mergedFrom?: string[];
  siblingPropertyIds?: string[];
  cpmOutlier?: {
    isOutlier: boolean;
    direction?: 'high' | 'low';
    categoryMedian: number;
    note: string;
  };
  exclusionReason?: string;
  indianRelevance: 'Primary Indian' | 'Regional Indian' | 'Niche / Global in India' | 'Non-Indian / Unsuitable';
}

export interface InventoryProperty {
  id: string;
  name: string;
  displayLabel: string;
  subtitle?: string;
  originalType: 'OTT' | 'CTV' | 'App' | 'Web';
  sources: OriginalCsvRow[];
  environments: Environment[];
  platforms: Platform[];
  mediaTypes: MediaType[];
  geographyScope: 'National' | 'Regional';
  geographies: string[]; // 'National', 'Top 8 metros', plus named states
  contentCategories: string[];
  languages: string[];
  cpmInr: number;
  floorCpmInr: number;
  totalIndiaReach: number;
  gender: Record<GenderKey, SplitMetric>;
  age: Record<AgeBandKey, SplitMetric>;
  householdIncome: Record<IncomeBandKey, SplitMetric & { label: string; range: string }>;
  affinities: string[];
  metros: Record<MetroKey, SplitMetric>;
  top8MetroSharePct: number;
  top8MetroUsers: number;
  restOfIndiaSharePct: number;
  restOfIndiaUsers: number;
  provenance: Record<ProvenanceField, FieldProvenance>;
  quality: PropertyQualityMeta;
}

export interface FilteredInventoryProperty extends InventoryProperty {
  filteredReach: number;
  filteredReachPct: number;
  filteredMetros: Record<MetroKey, number>;
  reachBreakdown: {
    baseReach: number;
    geoMultiplier: number;
    genderMultiplier: number;
    ageMultiplier: number;
    incomeMultiplier: number;
    isModelledIntersection: boolean;
    assumptionNote: string;
  };
}

export interface InventoryFilterState {
  search: string;
  platforms: string[];
  mediaTypes: string[];
  environments: string[];
  geographies: string[];
  contentCategories: string[];
  languages: string[];
  floorCpmMin: number | null;
  floorCpmMax: number | null;
  affinities: string[];
  genders: string[];
  ages: string[];
  householdIncomes: string[];
  includeFlagged: boolean;
  includeExcluded: boolean;
}

export type SortField =
  | 'name'
  | 'filteredReach'
  | 'totalIndiaReach'
  | 'top8MetroUsers'
  | 'cpmInr'
  | 'floorCpmInr'
  | 'femalePct'
  | 'malePct'
  | 'age25_34Pct'
  | 'premiumIncomePct';

export type SortDirection = 'asc' | 'desc';

export interface InventoryQueryResponse {
  items: FilteredInventoryProperty[];
  totalMatching: number;
  totalLiveProperties: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    avgCpmInr: number;
    avgFloorCpmInr: number;
    combinedGrossFilteredReach: number;
    combinedGrossIndiaReach: number;
    overlapWarning: string;
    activeFilterCount: number;
  };
  emptyStateSuggestions: string[];
}

export interface DataQualityReport {
  generatedAt: string;
  summary: {
    originalCsvRecords: number;
    normalizedLiveRecords: number;
    mergedDuplicateGroups: number;
    excludedRecords: number;
    flaggedLiveRecords: number;
    cpmOutliersCount: number;
    crossScreenSiblingsCount: number;
  };
  duplicatesAndMerges: Array<{
    mergedPropertyId: string;
    mergedPropertyName: string;
    sourceRows: OriginalCsvRow[];
    action: string;
    rationale: string;
  }>;
  crossScreenSeparations: Array<{
    brand: string;
    propertyIds: string[];
    environments: string[];
    rationale: string;
  }>;
  cpmOutliers: Array<{
    propertyId: string;
    propertyName: string;
    type: string;
    cpmInr: number;
    categoryMedian: number;
    severity: 'High' | 'Notice';
    handling: string;
  }>;
  excludedProperties: Array<{
    id: string;
    propertyName: string;
    type: string;
    cpmInr: number;
    monthlyUsers: number;
    reason: string;
    category: 'Non-Indian' | 'Non-Brand-Safe Utility' | 'Sub-Scale / Unverified';
  }>;
  flaggedProperties: Array<{
    id: string;
    propertyName: string;
    flags: string[];
    confidence: ConfidenceLevel;
    note: string;
  }>;
  validationChecks: Array<{
    checkName: string;
    passed: boolean;
    details: string;
  }>;
}

export interface Shortlist {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  propertyIds: string[];
}

export interface BudgetEstimateRequest {
  budgetInr: number;
  propertyIds: string[];
  customCpmInr?: number;
  useFloorCpm?: boolean;
}

export interface BudgetEstimateResponse {
  budgetInr: number;
  effectiveCpmInr: number;
  cpmSource: 'custom' | 'blended_rate_card' | 'blended_floor';
  estimatedImpressions: number;
  estimatedCampaignCostInr: number;
  grossSelectedIndiaReach: number;
  grossSelectedTop8MetroReach: number;
  estimatedDeduplicatedReachMin: number;
  estimatedDeduplicatedReachMax: number;
  avgFrequencyEstimate: number;
  perPropertyBreakdown: Array<{
    id: string;
    name: string;
    environments: Environment[];
    cpmInr: number;
    floorCpmInr: number;
    allocatedBudgetInr: number;
    estimatedImpressions: number;
    totalIndiaReach: number;
  }>;
  methodologyNote: string;
}

