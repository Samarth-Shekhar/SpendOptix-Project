import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeProcessedArtifacts } from './pipeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..', '..');

const { properties, report } = writeProcessedArtifacts(rootDir);
console.log(
  `[SpendOptix Pipeline] Processed ${report.summary.originalCsvRecords} CSV rows -> ${report.summary.normalizedLiveRecords} live properties, ${report.summary.excludedRecords} excluded, ${report.summary.mergedDuplicateGroups} merged.`
);
console.log(
  `[SpendOptix Pipeline] Validation checks passed: ${report.validationChecks.every((c) => c.passed)} (${properties.length} total records written).`
);

