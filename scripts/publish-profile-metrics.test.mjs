import assert from 'node:assert/strict';
import {
  buildProfileMetricsPayload,
  computeAgenticSdlcCoverage,
  sanitizeProfileMetricsPayload,
} from './profile-metrics.mjs';

const improved = buildProfileMetricsPayload({
  generatedAt: '2026-05-31T00:00:00.000Z',
  current: { fromDate: '2026-05-01', toDate: '2026-05-30', requests: 100, antiPatternOccurrences: 10 },
  previous: { fromDate: '2026-04-01', toDate: '2026-04-30', requests: 100, antiPatternOccurrences: 20 },
  promptQualityScore: 80,
  codeReviewVerificationScore: 70,
  toolMasteryScore: 60,
  contextHealthScore: 90,
  agenticSdlcCoverage: 50,
});
assert.equal(improved.metrics.antiPatternRate, 10);
assert.equal(improved.metrics.antiPatternResolutionRate, 50);
assert.equal(improved.metrics.aiPracticeScore, 67);

const worse = buildProfileMetricsPayload({
  generatedAt: '2026-05-31T00:00:00.000Z',
  current: { fromDate: '2026-05-01', toDate: '2026-05-30', requests: 100, antiPatternOccurrences: 30 },
  previous: { fromDate: '2026-04-01', toDate: '2026-04-30', requests: 100, antiPatternOccurrences: 10 },
  promptQualityScore: 100,
  codeReviewVerificationScore: 100,
  toolMasteryScore: 100,
  contextHealthScore: 100,
  agenticSdlcCoverage: 100,
});
assert.equal(worse.metrics.antiPatternResolutionRate, 0);

const highRate = buildProfileMetricsPayload({
  generatedAt: '2026-05-31T00:00:00.000Z',
  current: { fromDate: '2026-05-01', toDate: '2026-05-30', requests: 10, antiPatternOccurrences: 25 },
  previous: { fromDate: '2026-04-01', toDate: '2026-04-30', requests: 10, antiPatternOccurrences: 30 },
  promptQualityScore: 50,
  codeReviewVerificationScore: 50,
  toolMasteryScore: 50,
  contextHealthScore: 50,
  agenticSdlcCoverage: 50,
});
assert.equal(highRate.metrics.antiPatternRate, 250);

assert.equal(computeAgenticSdlcCoverage({
  workTypeDistribution: {
    feature: 6,
    test: 3,
    docs: 2,
    config: 1,
    'code review': 1,
    'bug fix': 0,
    refactor: 0,
    style: 0,
    other: 0,
  },
  mcpServerCount: 2,
  hasAgenticWorkflows: true,
  hasWorkflows: true,
  hasContextFiles: true,
}), 100);

const sanitized = sanitizeProfileMetricsPayload({
  ...improved,
  workspaceName: 'private-workspace',
  promptPreview: 'private prompt',
});
assert.equal(sanitized.workspaceName, undefined);
assert.equal(sanitized.promptPreview, undefined);
assert.doesNotMatch(JSON.stringify(sanitized), /private-workspace|private prompt/);
