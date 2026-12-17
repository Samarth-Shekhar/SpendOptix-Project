import type {
  FilteredInventoryProperty,
  InventoryFilterState,
} from '../types';
import {
  AFFINITY_SEGMENTS,
  AGE_BANDS,
  CONTENT_CATEGORIES,
  ENVIRONMENTS,
  LANGUAGES,
  MEDIA_TYPES,
  PLATFORMS,
} from '../types';

export function formatReach(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000) {
    const m = num / 1_000_000;
    return m >= 100 ? `${Math.round(m)}M` : `${Number(m.toFixed(1))}M`;
  }
  if (num >= 1_000) {
    const k = num / 1_000;
    return k >= 100 ? `${Math.round(k)}K` : `${Number(k.toFixed(1))}K`;
  }
  return num.toLocaleString('en-IN');
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatNumber(num: number): string {
  return Math.round(num).toLocaleString('en-IN');
}

export function exportPropertiesToCsv(
  properties: FilteredInventoryProperty[],
  filename = 'spendoptix-inventory-export.csv'
) {
  const headers = [
    'Property ID',
    'Property Name',
    'Environment',
    'Platforms',
    'Media Type',
    'Geography',
    'Content Categories',
    'Languages',
    'CPM (INR)',
    'Floor CPM (INR)',
    'Total India MAU',
    'Filtered Reach',
    'Filtered Reach %',
    'Top 8 Metros Reach',
    'Top 8 Metros Share %',
    'Male %',
    'Female %',
    'Age 25-34 %',
    'Premium HHI %',
    'Confidence',
    'Data Flags',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = properties.map((p) => [
    p.id,
    p.displayLabel,
    p.environments.join('; '),
    p.platforms.join('; '),
    p.mediaTypes.join('; '),
    p.geographies.slice(0, 4).join('; '),
    p.contentCategories.join('; '),
    p.languages.join('; '),
    p.cpmInr,
    p.floorCpmInr,
    p.totalIndiaReach,
    p.filteredReach,
    `${p.filteredReachPct}%`,
    p.top8MetroUsers,
    `${p.top8MetroSharePct}%`,
    `${p.gender.male.pct}%`,
    `${p.gender.female.pct}%`,
    `${p.age['25–34'].pct}%`,
    `${p.householdIncome.premium.pct}%`,
    p.quality.overallConfidence,
    p.quality.flags.join(' | '),
  ]);

  const csvContent =
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Rule-based natural-language brief parser ("Paste a brief, get filters").
 * Handles the exact assignment Test Brief as well as general media planning briefs.
 */
export function parseBriefToFilters(
  briefText: string,
  baseState: InventoryFilterState
): { filters: InventoryFilterState; matchedSummary: string[] } {
  const text = briefText.toLowerCase();
  const next: InventoryFilterState = {
    ...baseState,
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
  };
  const summary: string[] = [];

  // Gender
  if (/\b(women|female|ladies|mothers|moms)\b/.test(text)) {
    next.genders.push('Female');
    summary.push('Gender: Female');
  }
  if (/\b(men|male|guys)\b/.test(text) && !/\bwomen\b/.test(text)) {
    next.genders.push('Male');
    summary.push('Gender: Male');
  }

  // Age bands
  for (const band of AGE_BANDS) {
    const asciiBand = band.replace('–', '-');
    if (text.includes(band) || text.includes(asciiBand)) {
      next.ages.push(band);
      summary.push(`Age: ${band}`);
    }
  }
  if (text.includes('gen z') || text.includes('college')) {
    if (!next.ages.includes('18–24')) next.ages.push('18–24');
  }

  // Geography
  if (/\b(metros|top 8|top-8|tier 1|tier-1)\b/.test(text)) {
    next.geographies.push('Top 8 metros');
    summary.push('Geography: Top 8 metros');
  } else if (/\b(national|pan india|pan-india|all india)\b/.test(text)) {
    next.geographies.push('National');
    summary.push('Geography: National');
  }

  // Languages
  for (const lang of LANGUAGES) {
    if (text.includes(lang.toLowerCase())) {
      next.languages.push(lang);
    }
  }
  if (next.languages.length > 0) {
    summary.push(`Languages: ${next.languages.join(', ')}`);
  }

  // Media Type
  for (const mt of MEDIA_TYPES) {
    if (text.includes(mt.toLowerCase())) {
      next.mediaTypes.push(mt);
    }
  }
  if (next.mediaTypes.length > 0) {
    summary.push(`Media Type: ${next.mediaTypes.join(', ')}`);
  }

  // Environments
  if (/\b(ott)\b/.test(text)) next.environments.push('OTT');
  if (/\b(ctv|smart tv|connected tv)\b/.test(text)) next.environments.push('CTV');
  if (/\b(web|mweb)\b/.test(text)) next.environments.push('Web/mWeb');
  if (/\b(mobile app|apps)\b/.test(text)) next.environments.push('App');
  if (next.environments.length > 0) {
    summary.push(`Environment: ${next.environments.join(', ')}`);
  }

  // Platforms
  for (const pl of PLATFORMS) {
    if (text.includes(pl.toLowerCase()) || (pl === 'CTV / Smart TV' && /\b(ctv|smart tv)\b/.test(text))) {
      next.platforms.push(pl);
    }
  }
  if (next.platforms.length > 0) {
    summary.push(`Platform: ${next.platforms.join(', ')}`);
  }

  // Content categories
  for (const cat of CONTENT_CATEGORIES) {
    if (text.includes(cat.toLowerCase())) {
      next.contentCategories.push(cat);
    }
  }
  if (next.contentCategories.length > 0) {
    summary.push(`Categories: ${next.contentCategories.join(', ')}`);
  }

  // Affinities
  for (const aff of AFFINITY_SEGMENTS) {
    const keyword = aff.toLowerCase().split(' ')[0];
    if (text.includes(aff.toLowerCase()) || (keyword.length > 4 && text.includes(keyword))) {
      next.affinities.push(aff);
    }
  }
  if (next.affinities.length > 0) {
    summary.push(`Affinities: ${next.affinities.join(', ')}`);
  }

  // Household income (only match "premium" if paired with income/affluent/hhi, NOT "premium video")
  if (/\b(affluent|high income|hhi|rich|1 lakh|1,00,000|premium audience|premium household)\b/.test(text)) {
    next.householdIncomes.push('Premium');
    summary.push('Income: Premium');
  }
  if (/\b(upper middle|upper-middle)\b/.test(text)) {
    next.householdIncomes.push('Upper-Middle');
    summary.push('Income: Upper-Middle');
  }

  // CPM / Floor CPM cap (e.g. "under ₹250", "below 200 cpm", "<= 250")
  const cpmMatch = text.match(/(?:under|below|max|<=|less than|within)\s*₹?\s*(\d{2,4})\s*(?:rs|inr|cpm)?/);
  if (cpmMatch) {
    next.floorCpmMax = Number(cpmMatch[1]);
    summary.push(`Floor CPM ≤ ₹${next.floorCpmMax}`);
  }

  return { filters: next, matchedSummary: summary };
}

