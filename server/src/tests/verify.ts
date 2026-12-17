import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeProcessedArtifacts } from '../data/pipeline.js';
import { DEFAULT_FILTER_STATE, queryInventory } from '../services/inventoryService.js';
import { calculateBudgetEstimate } from '../services/budgetService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..', '..');

console.log('Running SpendOptix verification tests...\n');

// 1. Run pipeline
const { properties, report } = writeProcessedArtifacts(rootDir);

assert.equal(report.summary.originalCsvRecords, 30, 'CSV must have 30 original rows');
assert.equal(report.summary.excludedRecords, 3, 'Should exclude 3 non-Indian/unsuitable rows');
assert.equal(report.summary.mergedDuplicateGroups, 1, 'Should merge Aaj Tak Web + App');
assert.equal(
  report.validationChecks.every((c) => c.passed),
  true,
  'All automated pipeline validation checks must pass'
);

// Check Aaj Tak merged once
const aajTakProps = properties.filter((p) => p.name.toLowerCase().includes('aaj tak'));
assert.equal(aajTakProps.length, 1, 'Aaj Tak must appear exactly once');
assert.equal(aajTakProps[0].sources.length, 2, 'Aaj Tak must retain both CSV sources');

// Check OTT vs CTV separated for JioHotstar and ZEE5
assert.ok(properties.find((p) => p.id === 'jiohotstar-ott'), 'JioHotstar OTT exists');
assert.ok(properties.find((p) => p.id === 'jiohotstar-ctv'), 'JioHotstar CTV exists');
assert.ok(properties.find((p) => p.id === 'zee5-ott'), 'ZEE5 OTT exists');
assert.ok(properties.find((p) => p.id === 'zee5-ctv'), 'ZEE5 CTV exists');

// 2. Multi-language OTT test (Tamil & Telugu)
const tamilRes = queryInventory(properties, {
  ...DEFAULT_FILTER_STATE,
  languages: ['Tamil'],
});
assert.ok(
  tamilRes.items.some((p) => p.id === 'jiohotstar-ott'),
  'JioHotstar must match Tamil filter'
);
assert.ok(
  tamilRes.items.some((p) => p.id === 'sun-nxt-ott'),
  'Sun NXT must match Tamil filter'
);

const teluguRes = queryInventory(properties, {
  ...DEFAULT_FILTER_STATE,
  languages: ['Telugu'],
});
assert.ok(
  teluguRes.items.some((p) => p.id === 'jiohotstar-ott'),
  'JioHotstar must match Telugu filter'
);
assert.ok(
  teluguRes.items.some((p) => p.id === 'eenadu-web'),
  'Eenadu must match Telugu filter'
);

// 3. Test Brief: "Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM."
const testBriefRes = queryInventory(properties, {
  ...DEFAULT_FILTER_STATE,
  genders: ['Female'],
  ages: ['25–34'],
  geographies: ['Top 8 metros'],
  languages: ['Hindi', 'English'],
  mediaTypes: ['Video'],
  floorCpmMax: 250,
});

assert.ok(testBriefRes.totalMatching >= 10, 'Test brief should return solid matching video properties');
assert.equal(testBriefRes.items[0].id, 'jiohotstar-ott', 'JioHotstar OTT should lead by filtered reach');
assert.ok(
  testBriefRes.items.some((p) => p.id === 'zee5-ott'),
  'ZEE5 OTT should match test brief'
);
assert.ok(
  !testBriefRes.items.some((p) => p.id === 'samsung-tv-plus-ctv'),
  'Samsung TV Plus (Floor ₹254 > ₹250) should be filtered out by Floor CPM <= 250'
);
assert.ok(
  !testBriefRes.items.some((p) => p.id === 'sun-nxt-ott'),
  'Sun NXT (South languages) should not match Hindi & English brief'
);
assert.ok(
  testBriefRes.items.every((p) => p.filteredReach > 0 && p.floorCpmInr <= 250),
  'Every matching property must have positive filtered reach and floor CPM <= 250'
);

// 4. Empty state suggestion test
const emptyRes = queryInventory(properties, {
  ...DEFAULT_FILTER_STATE,
  languages: ['Odia'],
  platforms: ['CTV / Smart TV'],
});
assert.equal(emptyRes.totalMatching, 0);
assert.ok(emptyRes.emptyStateSuggestions.length > 0, 'Empty state must suggest filters to loosen');

// 5. Budget calculator formula test
const budget = calculateBudgetEstimate(properties, {
  budgetInr: 1_000_000,
  propertyIds: ['jiohotstar-ott'],
});
const expectedImps = Math.round((1_000_000 / 155) * 1000);
assert.equal(budget.estimatedImpressions, expectedImps, 'Impressions = (Budget / CPM) * 1000');

console.log('All verification assertions passed!');
console.log(`Test Brief Top 5 Results (${testBriefRes.totalMatching} total matches, Avg CPM ₹${testBriefRes.summary.avgCpmInr}):`);
testBriefRes.items.slice(0, 5).forEach((p, idx) => {
  console.log(
    `  ${idx + 1}. ${p.displayLabel} | Env: ${p.environments.join(', ')} | Filtered Reach: ${(
      p.filteredReach / 1_000_000
    ).toFixed(2)}M (${p.filteredReachPct}% of ${(p.totalIndiaReach / 1_000_000).toFixed(
      1
    )}M) | CPM ₹${p.cpmInr} / Floor ₹${p.floorCpmInr}`
  );
});

