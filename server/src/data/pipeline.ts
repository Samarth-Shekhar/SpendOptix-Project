import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import type {
  DataQualityReport,
  InventoryProperty,
  OriginalCsvRow,
} from '../../../shared/types/inventory.js';
import {
  PROPERTY_RULES,
  allocateMetroSplits,
  allocateSplitsExact,
  buildAgeSplitObject,
  buildGenderSplitObject,
  buildIncomeSplitObject,
  buildProvenance,
  type PropertyProfileRule,
} from './estimationEngine.js';

function mapRawRowToRuleKey(row: OriginalCsvRow): string {
  const name = row.property_name.toLowerCase();
  const type = row.type.toLowerCase();

  if (name.includes('aaj tak') || name.includes('aajtak')) return 'aaj-tak|merged';
  if (name.includes('jiohotstar')) return `jiohotstar|${type}`;
  if (name.includes('zee5')) return `zee5|${type}`;
  if (name.includes('sun nxt')) return `sun-nxt|${type}`;
  if (name.includes('jiotv+')) return `jiotv-plus|${type}`;
  if (name.includes('jio setup box')) return `jio-setup-box|${type}`;
  if (name.includes('xiaomi tv+')) return `xiaomi-tv-plus|${type}`;
  if (name.includes('samsung tv plus')) return `samsung-tv-plus|${type}`;
  if (name.includes('dramabox')) return `dramabox|${type}`;
  if (name.includes('viki')) return `viki|${type}`;
  if (name.includes('soda reels')) return `soda-reels|${type}`;
  if (name.includes('fun drama')) return `fun-drama|${type}`;
  if (name.includes('tcl channel')) return `tcl-channel|${type}`;
  if (name.includes('movieark')) return `movieark|${type}`;
  if (name.includes('moneycontrol')) return `moneycontrol|${type}`;
  if (name.includes('newsbytesapp')) return `newsbytesapp|${type}`;
  if (name.includes('cricbuzz')) return `cricbuzz|${type}`;
  if (name.includes('navbharattimes')) return `navbharattimes|${type}`;
  if (name.includes('learncbse')) return `learncbse|${type}`;
  if (name.includes('hindustantimes')) return `hindustantimes|${type}`;
  if (name.includes('livehindustan')) return `livehindustan|${type}`;
  if (name.includes('jagran')) return `jagran|${type}`;
  if (name.includes('eenadu')) return `eenadu|${type}`;
  if (name.includes('plex')) return `plex|${type}`;
  if (name.includes('browsehere')) return `browsehere|${type}`;
  if (name.includes('coolita')) return `coolita|${type}`;

  throw new Error(`Unmapped CSV row: ${row.property_name} (${row.type})`);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function runDataPipeline(rootDir: string): {
  properties: InventoryProperty[];
  report: DataQualityReport;
} {
  const csvPath = path.join(rootDir, 'data', 'original', 'inventory_sample.csv');
  const csvContent = fs.readFileSync(csvPath, 'utf-8');

  const rawRecords = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Array<{
    property_name: string;
    type: 'OTT' | 'CTV' | 'App' | 'Web';
    cpm_inr: string;
    monthly_users: string;
  }>;

  const parsedRows: OriginalCsvRow[] = rawRecords.map((r, idx) => ({
    rowNumber: idx + 1,
    property_name: r.property_name,
    type: r.type,
    cpm_inr: Number(String(r.cpm_inr).replace(/,/g, '')),
    monthly_users: Number(String(r.monthly_users).replace(/,/g, '')),
  }));

  // Compute median CPM by original CSV type for outlier detection
  const cpmsByType: Record<string, number[]> = {};
  for (const row of parsedRows) {
    cpmsByType[row.type] = cpmsByType[row.type] ?? [];
    cpmsByType[row.type].push(row.cpm_inr);
  }
  const mediansByType: Record<string, number> = {};
  for (const [t, vals] of Object.entries(cpmsByType)) {
    mediansByType[t] = median(vals);
  }

  // Group rows by normalized rule key (merges Aaj Tak App + Web)
  const grouped = new Map<string, { rule: PropertyProfileRule; rows: OriginalCsvRow[] }>();
  for (const row of parsedRows) {
    const key = mapRawRowToRuleKey(row);
    const rule = PROPERTY_RULES[key];
    if (!rule) throw new Error(`Missing rule for key: ${key}`);
    const existing = grouped.get(key);
    if (existing) {
      existing.rows.push(row);
    } else {
      grouped.set(key, { rule, rows: [row] });
    }
  }

  const properties: InventoryProperty[] = [];
  const duplicatesAndMerges: DataQualityReport['duplicatesAndMerges'] = [];
  const cpmOutliers: DataQualityReport['cpmOutliers'] = [];
  const excludedProperties: DataQualityReport['excludedProperties'] = [];
  const flaggedProperties: DataQualityReport['flaggedProperties'] = [];

  for (const [, { rule, rows }] of grouped.entries()) {
    const isMerged = rows.length > 1;

    // Calculate reach and CPM
    let totalIndiaReach: number;
    let cpmInr: number;
    const primaryType = rows[0].type;

    if (isMerged && rule.id === 'aaj-tak') {
      // Assumed deduplicated union for Aaj Tak (unverified, no device-graph panel in CSV):
      // 70M Web + 15M App - assumed 2/3 app-on-web overlap (10M) = 75M
      const webRow = rows.find((r) => r.type === 'Web')!;
      const appRow = rows.find((r) => r.type !== 'Web')!;
      const estimatedOverlap = Math.round((appRow.monthly_users * 2) / 3);
      totalIndiaReach = webRow.monthly_users + appRow.monthly_users - estimatedOverlap;

      // Gross surface-reach weighted blended CPM across the two ad-serving surfaces:
      // (70M * ₹70 + 15M * ₹110) / (70M + 15M) = ₹77.06 -> ₹77
      // Consistent with impression delivery across both surfaces even for overlapping users.
      const totalGrossImpressionWeight = webRow.monthly_users + appRow.monthly_users;
      cpmInr = Math.round(
        (webRow.monthly_users * webRow.cpm_inr + appRow.monthly_users * appRow.cpm_inr) /
          totalGrossImpressionWeight
      );

      duplicatesAndMerges.push({
        mergedPropertyId: rule.id,
        mergedPropertyName: rule.canonicalName,
        sourceRows: rows,
        action: 'Merged 2 source rows into 1 unified multi-environment property',
        rationale:
          'Hindi News:Aaj Tak Live TV App (OTT/App, 15M MAU, ₹110 CPM) and aajtak.in (Web, 70M MAU, ₹70 CPM) belong to the same TV Today / Aaj Tak digital brand. Combined reach (75M) uses an assumed, unverified 2/3 app-on-web overlap (10M) because the CSV has no cross-device panel. Blended CPM (₹77) is weighted by gross surface MAU (70M/85M at ₹70 + 15M/85M at ₹110) because overlapping users still generate impressions on each surface.',
      });
    } else {
      totalIndiaReach = rows[0].monthly_users;
      cpmInr = rows[0].cpm_inr;
    }

    const floorCpmInr = Math.min(cpmInr, Math.max(1, Math.round(cpmInr * rule.floorCpmFactor)));

    // Outlier check relative to type median (>= 1.4x median or tiny MAU with high CPM)
    const typeMedian = mediansByType[primaryType] ?? cpmInr;
    const isHighCpmOutlier = cpmInr >= typeMedian * 1.4;
    const isSubScaleHighCpm = totalIndiaReach < 300_000 && cpmInr > 120;
    let cpmOutlierMeta: InventoryProperty['quality']['cpmOutlier'] = undefined;

    if (isHighCpmOutlier || isSubScaleHighCpm) {
      const note = isHighCpmOutlier
        ? `Rate-card CPM ₹${cpmInr} is ${Math.round(((cpmInr - typeMedian) / typeMedian) * 100)}% above ${primaryType} median (₹${typeMedian}).`
        : `Disproportionate ₹${cpmInr} CPM for sub-scale ${(totalIndiaReach / 1000).toFixed(0)}K India MAU.`;
      cpmOutlierMeta = {
        isOutlier: true,
        direction: 'high',
        categoryMedian: typeMedian,
        note,
      };
      cpmOutliers.push({
        propertyId: rule.id,
        propertyName: rule.displayLabel,
        type: primaryType,
        cpmInr,
        categoryMedian: typeMedian,
        severity: isHighCpmOutlier ? 'High' : 'Notice',
        handling: rule.exclusionReason
          ? 'Excluded due to non-Indian/unviable inventory + CPM outlier'
          : 'Retained live with High-CPM Outlier flag; Floor CPM capped at ≤77% of rate card',
      });
    }

    // Exact splits summing to 100% and totalIndiaReach
    const genderSplits = allocateSplitsExact(rule.genderWeights, totalIndiaReach);
    const ageSplits = allocateSplitsExact(rule.ageWeights, totalIndiaReach);
    const incomeSplits = allocateSplitsExact(rule.incomeWeights, totalIndiaReach);
    const metroData = allocateMetroSplits(
      rule.metroRelativeWeights,
      rule.top8MetroSharePct,
      totalIndiaReach
    );

    const status: InventoryProperty['quality']['status'] = rule.exclusionReason
      ? 'excluded'
      : rule.hasQualityWarning
      ? 'flagged'
      : 'live';

    if (rule.exclusionReason) {
      excludedProperties.push({
        id: rule.id,
        propertyName: rows.map((r) => r.property_name).join(' / '),
        type: primaryType,
        cpmInr,
        monthlyUsers: totalIndiaReach,
        reason: rule.exclusionReason,
        category: rule.id === 'browsehere-ctv' ? 'Non-Brand-Safe Utility' : 'Non-Indian',
      });
    } else if (rule.hasQualityWarning) {
      flaggedProperties.push({
        id: rule.id,
        propertyName: rule.displayLabel,
        flags: rule.flags,
        confidence: rule.overallConfidence,
        note: rule.subtitle ?? rule.flags.join('; '),
      });
    }

    // Link cross-screen siblings (OTT vs CTV kept separate)
    const siblingMap: Record<string, string[]> = {
      'jiohotstar-ott': ['jiohotstar-ctv'],
      'jiohotstar-ctv': ['jiohotstar-ott'],
      'zee5-ott': ['zee5-ctv'],
      'zee5-ctv': ['zee5-ott'],
      'jiotv-plus-ott': ['jiotv-plus-ctv', 'jio-set-top-box-ctv'],
      'jiotv-plus-ctv': ['jiotv-plus-ott', 'jio-set-top-box-ctv'],
      'jio-set-top-box-ctv': ['jiotv-plus-ott', 'jiotv-plus-ctv'],
    };

    const prop: InventoryProperty = {
      id: rule.id,
      name: rule.canonicalName,
      displayLabel: rule.displayLabel,
      subtitle: rule.subtitle,
      originalType: primaryType,
      sources: rows,
      environments: rule.environments,
      platforms: rule.platforms,
      mediaTypes: rule.mediaTypes,
      geographyScope: rule.geographyScope,
      geographies: rule.geographies,
      contentCategories: rule.contentCategories,
      languages: rule.languages,
      cpmInr,
      floorCpmInr,
      totalIndiaReach,
      gender: buildGenderSplitObject(genderSplits),
      age: buildAgeSplitObject(ageSplits),
      householdIncome: buildIncomeSplitObject(incomeSplits),
      affinities: rule.affinities,
      metros: metroData.metros,
      top8MetroSharePct: metroData.top8MetroSharePct,
      top8MetroUsers: metroData.top8MetroUsers,
      restOfIndiaSharePct: metroData.restOfIndiaSharePct,
      restOfIndiaUsers: metroData.restOfIndiaUsers,
      provenance: buildProvenance(rule, isMerged, cpmOutlierMeta?.note),
      quality: {
        status,
        overallConfidence: rule.overallConfidence,
        flags: rule.flags,
        mergedFrom: isMerged ? rows.map((r) => `${r.property_name} (${r.type})`) : undefined,
        siblingPropertyIds: siblingMap[rule.id],
        cpmOutlier: cpmOutlierMeta,
        exclusionReason: rule.exclusionReason,
        indianRelevance: rule.indianRelevance,
      },
    };

    properties.push(prop);
  }

  // Automated self-validation checks
  const liveProps = properties.filter((p) => p.quality.status !== 'excluded');
  const allPctsSumTo100 = properties.every((p) => {
    const gSum = p.gender.male.pct + p.gender.female.pct + p.gender.unknown.pct;
    const aSum = Object.values(p.age).reduce((acc, v) => acc + v.pct, 0);
    const iSum = Object.values(p.householdIncome).reduce((acc, v) => acc + v.pct, 0);
    return gSum === 100 && aSum === 100 && iSum === 100;
  });

  const allUserCountsMatchReach = properties.every((p) => {
    const gUsers = p.gender.male.users + p.gender.female.users + p.gender.unknown.users;
    const aUsers = Object.values(p.age).reduce((acc, v) => acc + v.users, 0);
    const iUsers = Object.values(p.householdIncome).reduce((acc, v) => acc + v.users, 0);
    const mUsers = p.top8MetroUsers + p.restOfIndiaUsers;
    return (
      gUsers === p.totalIndiaReach &&
      aUsers === p.totalIndiaReach &&
      iUsers === p.totalIndiaReach &&
      mUsers === p.totalIndiaReach
    );
  });

  const floorCpmValid = properties.every((p) => p.floorCpmInr > 0 && p.floorCpmInr <= p.cpmInr);
  const nonZeroReachValid = liveProps.every((p) => p.totalIndiaReach > 0);

  // Check uniqueness of demographic fingerprints across live properties
  const fingerprints = new Set(
    liveProps.map(
      (p) =>
        `${p.gender.male.pct}-${p.gender.female.pct}|${Object.values(p.age)
          .map((a) => a.pct)
          .join(',')}|${Object.values(p.householdIncome)
          .map((i) => i.pct)
          .join(',')}`
    )
  );
  const uniqueDemographics = fingerprints.size === liveProps.length;

  const crossScreenSeparations: DataQualityReport['crossScreenSeparations'] = [
    {
      brand: 'JioHotstar',
      propertyIds: ['jiohotstar-ott', 'jiohotstar-ctv'],
      environments: ['OTT/App/Web (₹155 CPM, 350M MAU)', 'CTV (₹220 CPM, 35M MAU)'],
      rationale:
        'Kept separate because mobile/web OTT and living-room CTV are sold on distinct rate cards (₹155 vs ₹220), have different co-viewing dynamics, and different metro/income profiles.',
    },
    {
      brand: 'ZEE5',
      propertyIds: ['zee5-ott', 'zee5-ctv'],
      environments: ['OTT/App/Web (₹180 CPM, 79M MAU)', 'CTV (₹235 CPM, 7.5M MAU)'],
      rationale:
        'Kept separate across OTT and CTV buying lines after normalizing raw title "ZEE5: Movies, TV Shows, Series".',
    },
    {
      brand: 'JioTV+ / Jio Set-Top Box',
      propertyIds: ['jiotv-plus-ott', 'jiotv-plus-ctv', 'jio-set-top-box-ctv'],
      environments: ['OTT (₹155, 18M)', 'CTV (₹165, 18M)', 'CTV STB (₹165, 15M)'],
      rationale:
        'Kept separate by buying environment (OTT vs CTV vs STB) and normalized casing ("Jiotv+" -> "JioTV+ (CTV)", "Jio Setup Box" -> "Jio Set-Top Box"). Flagged identical 18M MAU across JioTV+ OTT and CTV.',
    },
  ];

  const report: DataQualityReport = {
    generatedAt: new Date().toISOString(),
    summary: {
      originalCsvRecords: parsedRows.length,
      normalizedLiveRecords: liveProps.length,
      mergedDuplicateGroups: duplicatesAndMerges.length,
      excludedRecords: excludedProperties.length,
      flaggedLiveRecords: flaggedProperties.length,
      cpmOutliersCount: cpmOutliers.length,
      crossScreenSiblingsCount: crossScreenSeparations.length,
    },
    duplicatesAndMerges,
    crossScreenSeparations,
    cpmOutliers,
    excludedProperties,
    flaggedProperties,
    validationChecks: [
      {
        checkName: 'Demographic percentages sum to exactly 100%',
        passed: allPctsSumTo100,
        details: 'Verified Gender, Age bands, and Household Income bands each sum to 100% across all properties.',
      },
      {
        checkName: 'Demographic & Metro user counts sum to Total India Reach',
        passed: allUserCountsMatchReach,
        details: 'Verified Largest-Remainder integer allocation sums to exact totalIndiaReach for every property.',
      },
      {
        checkName: 'Floor CPM never exceeds rate-card CPM',
        passed: floorCpmValid,
        details: 'Every property has 0 < floorCpmInr <= cpmInr.',
      },
      {
        checkName: 'No live property has zero reach',
        passed: nonZeroReachValid,
        details: `All ${liveProps.length} live properties have positive monthly reach.`,
      },
      {
        checkName: 'Unique demographic splits per property',
        passed: uniqueDemographics,
        details: `${fingerprints.size} distinct demographic profiles across ${liveProps.length} live properties (zero copy-pasted splits).`,
      },
    ],
  };

  return { properties, report };
}

export function writeProcessedArtifacts(rootDir: string) {
  const { properties, report } = runDataPipeline(rootDir);

  const processedDir = path.join(rootDir, 'data', 'processed');
  const methodologyDir = path.join(rootDir, 'data', 'methodology');
  fs.mkdirSync(processedDir, { recursive: true });
  fs.mkdirSync(methodologyDir, { recursive: true });

  fs.writeFileSync(
    path.join(processedDir, 'inventory.json'),
    JSON.stringify(properties, null, 2),
    'utf-8'
  );
  fs.writeFileSync(
    path.join(processedDir, 'data_quality_report.json'),
    JSON.stringify(report, null, 2),
    'utf-8'
  );

  const methodologyDoc = {
    version: '1.0.0',
    updatedAt: new Date().toISOString(),
    overview:
      'SpendOptix Inventory Explorer starts from a 4-column CSV (property_name, type, cpm_inr, monthly_users) and enriches every field using deterministic, category-calibrated heuristics.',
    rules: {
      deduplication:
        'Cross-device brand duplicates in overlapping environments (e.g., aajtak.in Web + Hindi News:Aaj Tak Live TV App) are merged with an explicit cross-screen overlap discount. Distinct ad-buying formats (OTT vs CTV for JioHotstar, ZEE5, JioTV+) remain separate inventory lines.',
      exclusions:
        'Properties that primarily serve non-Indian audiences (Plex, Coolita Channel) or represent non-brand-safe browser utilities (BrowseHere) are excluded from default live planning while preserved in the Data Quality audit log.',
      floorCpm:
        'Derived per environment & tier (68%–78% of rate-card CPM), guaranteeing floorCpmInr <= cpmInr.',
      audienceSplits:
        'Gender, Age (18–55+), and Monthly Household Income bands are calibrated per property using genre, language, and device benchmarks (e.g., CTV smart-TV broadband affluence vs HSM Hindi news vs K-drama mobile). Percentages and user counts are allocated via Largest Remainder Method to sum strictly to 100% and Total India Reach.',
      filteredReachModel:
        'Combined audience reach multiplies Total India Reach by selected Geography share, Gender share, Age share, and Income share. Because marginal demographic distributions are independent estimates without cross-tabbed census panels, all multi-attribute intersections are explicitly labelled as Modelled Estimates.',
      multiPropertyOverlap:
        'Summing reach across multiple properties produces Gross Reach (with potential audience overlap), not deduplicated unique reach. The Budget Calculator reports both Gross Reach and a conservative deduplicated range.',
    },
  };

  fs.writeFileSync(
    path.join(methodologyDir, 'estimation_methodology.json'),
    JSON.stringify(methodologyDoc, null, 2),
    'utf-8'
  );

  return { properties, report };
}

