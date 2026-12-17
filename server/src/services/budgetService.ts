import type {
  BudgetEstimateRequest,
  BudgetEstimateResponse,
  InventoryProperty,
} from '../../../shared/types/inventory.js';

export function calculateBudgetEstimate(
  allProperties: InventoryProperty[],
  req: BudgetEstimateRequest
): BudgetEstimateResponse {
  const selected = req.propertyIds
    .map((id) => allProperties.find((p) => p.id === id))
    .filter((p): p is InventoryProperty => Boolean(p));

  const targetList =
    selected.length > 0
      ? selected
      : allProperties.filter((p) => p.quality.status !== 'excluded').slice(0, 3);

  const budgetInr = Math.max(1000, req.budgetInr);

  let effectiveCpmInr: number;
  let cpmSource: BudgetEstimateResponse['cpmSource'];

  if (req.customCpmInr && req.customCpmInr > 0) {
    effectiveCpmInr = req.customCpmInr;
    cpmSource = 'custom';
  } else if (req.useFloorCpm) {
    effectiveCpmInr = Math.round(
      targetList.reduce((s, p) => s + p.floorCpmInr, 0) / targetList.length
    );
    cpmSource = 'blended_floor';
  } else {
    effectiveCpmInr = Math.round(
      targetList.reduce((s, p) => s + p.cpmInr, 0) / targetList.length
    );
    cpmSource = 'blended_rate_card';
  }

  // Exact assignment formula: Estimated Impressions = (Budget / CPM) * 1,000
  const estimatedImpressions = Math.round((budgetInr / effectiveCpmInr) * 1000);
  const estimatedCampaignCostInr = Math.round((estimatedImpressions / 1000) * effectiveCpmInr);

  const grossSelectedIndiaReach = targetList.reduce((s, p) => s + p.totalIndiaReach, 0);
  const grossSelectedTop8MetroReach = targetList.reduce((s, p) => s + p.top8MetroUsers, 0);

  // Conservative deduplicated reach range across multi-property buys
  const maxReach = targetList.reduce((m, p) => Math.max(m, p.totalIndiaReach), 0);
  const incremental = grossSelectedIndiaReach - maxReach;
  const estimatedDeduplicatedReachMin =
    targetList.length <= 1
      ? maxReach
      : Math.min(750_000_000, Math.round(maxReach + incremental * 0.35));
  const estimatedDeduplicatedReachMax =
    targetList.length <= 1
      ? maxReach
      : Math.min(750_000_000, Math.round(maxReach + incremental * 0.65));

  // Proportional budget allocation weighted by reach capacity
  const totalReachWeight = grossSelectedIndiaReach || 1;
  const perPropertyBreakdown = targetList.map((p) => {
    const share = p.totalIndiaReach / totalReachWeight;
    const allocatedBudgetInr = Math.round(budgetInr * share);
    const propCpm =
      cpmSource === 'custom'
        ? effectiveCpmInr
        : cpmSource === 'blended_floor'
        ? p.floorCpmInr
        : p.cpmInr;
    const propImpressions = Math.round((allocatedBudgetInr / Math.max(1, propCpm)) * 1000);
    return {
      id: p.id,
      name: p.displayLabel,
      environments: p.environments,
      cpmInr: p.cpmInr,
      floorCpmInr: p.floorCpmInr,
      allocatedBudgetInr,
      estimatedImpressions: propImpressions,
      totalIndiaReach: p.totalIndiaReach,
    };
  });

  const avgDedupMid = Math.max(
    1,
    Math.round((estimatedDeduplicatedReachMin + estimatedDeduplicatedReachMax) / 2)
  );
  const avgFrequencyEstimate = Number((estimatedImpressions / avgDedupMid).toFixed(2));

  return {
    budgetInr,
    effectiveCpmInr,
    cpmSource,
    estimatedImpressions,
    estimatedCampaignCostInr,
    grossSelectedIndiaReach,
    grossSelectedTop8MetroReach,
    estimatedDeduplicatedReachMin,
    estimatedDeduplicatedReachMax,
    avgFrequencyEstimate,
    perPropertyBreakdown,
    methodologyNote:
      'Estimated Impressions = (Budget / CPM) × 1,000. Impressions measure ad deliveries (including repeat exposures), whereas Selected Inventory Reach measures potential monthly audience pool. Cross-property Gross Reach is not deduplicated; an indicative 35%–65% incremental overlap range is provided.',
  };
}

