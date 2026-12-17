import type {
  DataQualityReport,
  FilteredInventoryProperty,
  InventoryFilterState,
} from '../types';
import { api } from './api';
import { formatInr, formatNumber, formatReach, parseBriefToFilters } from '../utils/format';

export interface OptixAiMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  suggestedFilters?: InventoryFilterState;
  filterLabels?: string[];
  comparisonRows?: Array<{
    id: string;
    name: string;
    env: string;
    cpm: string;
    floorCpm: string;
    indiaReach: string;
    metroShare: string;
    femalePct: string;
    age25_34: string;
    confidence: string;
  }>;
  propertyIdToInspect?: string;
}

export interface OptixAiContext {
  appliedFilters: InventoryFilterState;
  allLiveProperties: FilteredInventoryProperty[];
  currentMatches: FilteredInventoryProperty[];
  dqReport: DataQualityReport | null;
}

/**
 * Abstracted provider interface ready for future LLM integration.
 * Current implementation uses deterministic backend-powered queries only.
 */
export interface IOptixAiProvider {
  readonly modeLabel: string;
  respond(query: string, ctx: OptixAiContext): Promise<OptixAiMessage>;
}

const DEFAULT_BASE_FILTERS: InventoryFilterState = {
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

function parseBudgetInr(text: string): number {
  const lower = text.toLowerCase();
  const croreMatch = lower.match(/₹?\s*(\d+(?:\.\d+)?)\s*(?:cr|crore)/);
  if (croreMatch) return Math.round(Number(croreMatch[1]) * 10_000_000);

  const lakhMatch = lower.match(/₹?\s*(\d+(?:\.\d+)?)\s*(?:l|lac|lakh|lakhs)/);
  if (lakhMatch) return Math.round(Number(lakhMatch[1]) * 100_000);

  const numMatch = lower.match(/₹\s*([\d,]+)/);
  if (numMatch) {
    const val = Number(numMatch[1].replace(/,/g, ''));
    if (Number.isFinite(val) && val >= 1000) return val;
  }
  return 1_000_000; // default ₹10 lakh
}

export class DeterministicOptixAiProvider implements IOptixAiProvider {
  readonly modeLabel = 'Deterministic backend engine · Estimated figures labelled';

  async respond(query: string, ctx: OptixAiContext): Promise<OptixAiMessage> {
    const lower = query.toLowerCase().trim();
    const id = `msg-${Date.now()}`;

    // 1. Property Comparison (e.g., "Compare JioHotstar and ZEE5")
    if (/\b(compare|vs|versus|difference between)\b/.test(lower)) {
      const mentioned = ctx.allLiveProperties.filter((p) => {
        const nameLower = p.name.toLowerCase();
        const dispLower = p.displayLabel.toLowerCase();
        return lower.includes(nameLower) || lower.includes(dispLower);
      });

      // Prefer primary OTT line if both OTT and CTV exist for same brand unless CTV is mentioned
      const uniqueByBrand: FilteredInventoryProperty[] = [];
      const seenBrand = new Set<string>();
      for (const p of mentioned) {
        if (!lower.includes('ctv') && p.id.endsWith('-ctv') && seenBrand.has(p.name)) continue;
        if (!seenBrand.has(p.id)) {
          uniqueByBrand.push(p);
          seenBrand.add(p.name);
        }
      }

      const targets =
        uniqueByBrand.length >= 2
          ? uniqueByBrand.slice(0, 3)
          : ctx.allLiveProperties.filter((p) =>
              ['jiohotstar-ott', 'zee5-ott'].includes(p.id)
            );

      return {
        id,
        role: 'assistant',
        content: `Here is a side-by-side comparison using live backend data (audience splits & floor CPMs are estimated):`,
        comparisonRows: targets.map((p) => ({
          id: p.id,
          name: p.displayLabel,
          env: p.environments.join(', '),
          cpm: formatInr(p.cpmInr),
          floorCpm: formatInr(p.floorCpmInr),
          indiaReach: formatReach(p.totalIndiaReach),
          metroShare: `${p.top8MetroSharePct}% (${formatReach(p.top8MetroUsers)})`,
          femalePct: `${p.gender.female.pct}% (est.)`,
          age25_34: `${p.age['25–34'].pct}% (est.)`,
          confidence: p.quality.overallConfidence,
        })),
      };
    }

    // 2. Budget / Impression Estimate (e.g., "Estimate impressions for a ₹10 lakh campaign")
    if (/\b(impression|budget|lakh|crore|cost|spend|calculate)\b/.test(lower)) {
      const budgetInr = parseBudgetInr(query);
      const targetProps =
        ctx.currentMatches.length > 0
          ? ctx.currentMatches.slice(0, 5)
          : ctx.allLiveProperties.slice(0, 3);
      const est = await api.estimateBudget({
        budgetInr,
        propertyIds: targetProps.map((p) => p.id),
      });

      return {
        id,
        role: 'assistant',
        content: [
          `For a **${formatInr(est.budgetInr)}** campaign across the top ${est.perPropertyBreakdown.length} matching properties (${est.perPropertyBreakdown.map((p) => p.name).join(', ')}):`,
          `• **Estimated Impressions:** ${formatNumber(est.estimatedImpressions)} (using blended rate-card CPM of ${formatInr(est.effectiveCpmInr)})`,
          `• **Gross Selected Reach:** ${formatReach(est.grossSelectedIndiaReach)} India MAU (includes cross-property overlap)`,
          `• **Indicative Deduplicated Pool (est.):** ${formatReach(est.estimatedDeduplicatedReachMin)}–${formatReach(est.estimatedDeduplicatedReachMax)}`,
          `Formula: (${formatInr(est.budgetInr)} ÷ ${formatInr(est.effectiveCpmInr)}) × 1,000.`,
        ].join('\n'),
      };
    }

    // 3. Methodology / Confidence / Data Quality questions
    if (/\b(method|confidence|estimat|overlap|aaj tak|outlier|exclud|quality|why.*floor)\b/.test(lower)) {
      const dq = ctx.dqReport;
      return {
        id,
        role: 'assistant',
        content: [
          `**SpendOptix Data & Estimation Methodology:**`,
          `• **Known vs Estimated:** Only CSV Rate Card CPM and Total India MAU are known (except merged Aaj Tak, which uses an assumed 10M / 2⁄3 app-on-web overlap -> 75M reach, ₹77 blended CPM).`,
          `• **Demographics & Metros:** Calibrated per property from genre, language & device priors using Largest Remainder allocation so splits sum strictly to 100% and Total India Reach.`,
          `• **Confidence Levels:** High (verified primary Indian publishers), Medium (regional/merged/OEM CTV), Low (niche/sub-scale apps <1M MAU).`,
          dq
            ? `• **Dataset Hygiene:** ${dq.summary.originalCsvRecords} raw CSV rows -> ${dq.summary.normalizedLiveRecords} live properties, ${dq.summary.mergedDuplicateGroups} merged, ${dq.summary.excludedRecords} excluded, ${dq.summary.cpmOutliersCount} CPM outliers flagged.`
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }

    // 4. Explain why a property matches current campaign
    if (/\b(why|explain|match)\b/.test(lower)) {
      const specific = ctx.allLiveProperties.find(
        (p) => lower.includes(p.name.toLowerCase()) || lower.includes(p.displayLabel.toLowerCase())
      );
      const target = specific ?? ctx.currentMatches[0];
      if (!target) {
        return {
          id,
          role: 'assistant',
          content:
            'There are currently 0 properties matching your active filters. Try clicking "Clear all" or loosening Floor CPM / Language filters.',
        };
      }

      const activeReasons: string[] = [];
      if (ctx.appliedFilters.languages.length > 0) {
        const overlapLangs = target.languages.filter((l) =>
          ctx.appliedFilters.languages.includes(l)
        );
        activeReasons.push(`supports **${overlapLangs.join(', ')}**`);
      }
      if (ctx.appliedFilters.mediaTypes.length > 0) {
        activeReasons.push(`delivers **${target.mediaTypes.join(' & ')}** formats`);
      }
      if (ctx.appliedFilters.floorCpmMax !== null) {
        activeReasons.push(
          `est. Floor CPM **${formatInr(target.floorCpmInr)}** fits ≤ ${formatInr(ctx.appliedFilters.floorCpmMax)}`
        );
      }
      if (ctx.appliedFilters.genders.length > 0 || ctx.appliedFilters.ages.length > 0) {
        activeReasons.push(
          `audience splits include **${target.gender.female.pct}% Female**, **${target.age['25–34'].pct}% Age 25–34**, and **${target.top8MetroSharePct}% Top-8 Metro share** (est.)`
        );
      }

      return {
        id,
        role: 'assistant',
        propertyIdToInspect: target.id,
        content: [
          `**Why ${target.displayLabel} matches your current plan:**`,
          activeReasons.length > 0
            ? `• Criteria fit: ${activeReasons.join('; ')}.`
            : `• Available across **${target.environments.join(', ')}** (${target.platforms.join(', ')}) with ${target.languages.length} languages.`,
          `• **Filtered Reach (Modelled Est.):** ${formatReach(target.filteredReach)} (${target.filteredReachPct}% of ${formatReach(target.totalIndiaReach)} India MAU).`,
          `• **Pricing & Confidence:** Rate Card ${formatInr(target.cpmInr)}, Est. Floor ${formatInr(target.floorCpmInr)} · **${target.quality.overallConfidence} confidence**.`,
        ].join('\n'),
      };
    }

    // 5. Brief-to-Filters + Live Backend Inventory Query
    const { filters, matchedSummary } = parseBriefToFilters(query, DEFAULT_BASE_FILTERS);
    // For "premium video" queries, note OTT/CTV distinction cleanly
    const isPremiumVideoQuery = /\bpremium video\b/.test(lower);
    if (isPremiumVideoQuery && filters.mediaTypes.length === 0) {
      filters.mediaTypes = ['Video'];
      matchedSummary.push('Media Type: Video');
    }

    if (matchedSummary.length > 0) {
      const res = await api.getInventory(filters, {
        sortBy: 'filteredReach',
        sortDir: 'desc',
        page: 1,
        limit: 5,
      });

      const topLines = res.items
        .slice(0, 4)
        .map(
          (p, i) =>
            `${i + 1}. **${p.displayLabel}** (${p.environments.join('/')}) — ${formatReach(p.filteredReach)} est. filtered reach · ${formatInr(p.cpmInr)} CPM / ${formatInr(p.floorCpmInr)} floor · ${p.quality.overallConfidence} conf.`
        );

      return {
        id,
        role: 'assistant',
        suggestedFilters: filters,
        filterLabels: matchedSummary,
        content: [
          `Found **${res.totalMatching} matching properties** (Avg Rate Card CPM: **${formatInr(res.summary.avgCpmInr)}**, Gross Filtered Reach: **${formatReach(res.summary.combinedGrossFilteredReach)}**).`,
          isPremiumVideoQuery
            ? `_Note: "Premium video" maps to Media Type: Video (OTT/CTV + Web video); you can narrow strictly to OTT & CTV in the Explorer._`
            : '',
          topLines.length > 0 ? `Top results by modelled reach:\n${topLines.join('\n')}` : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
      };
    }

    // Fallback help
    return {
      id,
      role: 'assistant',
      content:
        'I can parse campaign briefs into filters, compare properties (e.g., "Compare JioHotstar and ZEE5"), estimate campaign impressions (e.g., "₹10 lakh campaign"), or explain estimation methodology. Try one of the suggested prompts below.',
    };
  }
}

export const optixAiProvider: IOptixAiProvider = new DeterministicOptixAiProvider();
