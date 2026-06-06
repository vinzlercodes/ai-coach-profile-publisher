import assert from 'node:assert/strict';
import {
  buildProfileMetricsPayload,
  computeAgenticSdlcCoverage,
  sanitizeProfileMetricsPayload,
} from './profile-metrics.mjs';
import { buildPayload } from './publish-profile-metrics.mjs';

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
  contextHealthWorkspaces: [
    {
      workspaceName: 'Visible Project',
      lookupWorkspaceId: 'lookup-id',
      contextHealthScore: 110,
      contextManagementScore: 111,
      contextQualityScore: 56.4,
      agenticReadinessScore: 40.2,
      instructionQualityScore: 87.7,
      progressiveDisclosureScore: 75.4,
      verdict: 'limited',
      avgUtilization: 44.44,
      peakUtilization: 120,
      compactions: 2.2,
      requestsWithTokens: 10.4,
      configFiles: 8.4,
      hasInstructions: true,
      hasPrompts: false,
      hasAgents: true,
      hasSkills: true,
      hasHooks: false,
      promptPreview: 'private prompt',
    },
  ],
});
assert.equal(sanitized.workspaceName, undefined);
assert.equal(sanitized.promptPreview, undefined);
assert.deepEqual(sanitized.contextHealthWorkspaces, [
  {
    workspaceName: 'Visible Project',
    lookupWorkspaceId: 'lookup-id',
    contextHealthScore: 100,
    contextManagementScore: 100,
    contextQualityScore: 56,
    agenticReadinessScore: 40,
    instructionQualityScore: 88,
    progressiveDisclosureScore: 75,
    verdict: 'limited',
    avgUtilization: 44.4,
    peakUtilization: 100,
    compactions: 2,
    requestsWithTokens: 10,
    configFiles: 8,
    hasInstructions: true,
    hasPrompts: false,
    hasAgents: true,
    hasSkills: true,
    hasHooks: false,
  },
]);
assert.doesNotMatch(JSON.stringify(sanitized), /private-workspace|private prompt/);

const weightedContextHealth = buildProfileMetricsPayload({
  generatedAt: '2026-05-31T00:00:00.000Z',
  current: { fromDate: '2026-05-01', toDate: '2026-05-30', requests: 100, antiPatternOccurrences: 0 },
  previous: { fromDate: '2026-04-01', toDate: '2026-04-30', requests: 100, antiPatternOccurrences: 0 },
  promptQualityScore: 50,
  codeReviewVerificationScore: 50,
  toolMasteryScore: 50,
  agenticSdlcCoverage: 50,
  contextHealthWorkspaces: [
    { workspaceName: 'Small', lookupWorkspaceId: 'Small', contextHealthScore: 90, contextQualityScore: 80, verdict: 'optimal', requestsWithTokens: 10 },
    { workspaceName: 'Large', lookupWorkspaceId: 'Large', contextHealthScore: 30, contextQualityScore: 20, verdict: 'limited', requestsWithTokens: 30 },
  ],
});
assert.equal(weightedContextHealth.metrics.contextHealthScore, 45);
assert.equal(weightedContextHealth.metrics.contextQualityScore, 35);

const contextCalls = [];
const qualityCalls = [];
const payload = buildPayload({
  analyzer: {
    getStats() { return { totalRequests: 40 }; },
    getAntiPatterns() { return { totalOccurrences: 0, groupScores: [] }; },
    getContextManagement(filter) {
      contextCalls.push(filter.workspaceId);
      const data = {
        Profile: { score: 90, weight: 10, verdict: 'optimal' },
        Doctor: { score: 30, weight: 30, verdict: 'limited' },
      }[filter.workspaceId];
      return {
        overallScore: data.score,
        workspaces: [{
          workspaceName: filter.workspaceId,
          score: data.score,
          verdict: data.verdict,
          avgUtilization: 25,
          peakUtilization: 80,
          compactionCount: 1,
          requestsWithTokens: data.weight,
        }],
      };
    },
    getConfigHealth(filter) {
      qualityCalls.push(filter.workspaceId);
      const data = {
        Profile: { score: 80, readiness: 60, quality: 70, pd: 50, files: 3, hasSkills: true },
        Doctor: { score: 20, readiness: 30, quality: 40, pd: 10, files: 1, hasSkills: false },
      }[filter.workspaceId];
      return {
        overallScore: data.score,
        agenticReadiness: { score: data.readiness },
        workspaces: [{
          instructionQualityScore: data.quality,
          progressiveDisclosureScore: data.pd,
          configFiles: Array.from({ length: data.files }, () => ({})),
          hasInstructions: true,
          hasPrompts: false,
          hasAgents: false,
          hasSkills: data.hasSkills,
          hasHooks: false,
        }],
      };
    },
  },
  sessions: [],
  workspaces: new Map(),
  classifyWorkType: () => 'other',
  toDateStr: timestamp => new Date(timestamp).toISOString().slice(0, 10),
  days: 30,
  contextHealthWorkspaces: [
    { workspaceName: 'Profile Display', lookupWorkspaceId: 'Profile' },
    { workspaceName: 'Open_Prior_Auth_Workbench', lookupWorkspaceId: 'Doctor' },
  ],
});
assert.deepEqual(contextCalls, ['Profile', 'Doctor']);
assert.deepEqual(qualityCalls, ['Profile', 'Doctor']);
assert.equal(payload.metrics.contextHealthScore, 45);
assert.equal(payload.metrics.contextQualityScore, 35);
assert.deepEqual(payload.contextHealthWorkspaces.map(workspace => workspace.workspaceName), [
  'Profile Display',
  'Open_Prior_Auth_Workbench',
]);
assert.deepEqual(payload.contextHealthWorkspaces.map(workspace => workspace.contextManagementScore), [90, 30]);
assert.deepEqual(payload.contextHealthWorkspaces.map(workspace => workspace.contextQualityScore), [80, 20]);
assert.deepEqual(payload.contextHealthWorkspaces.map(workspace => workspace.agenticReadinessScore), [60, 30]);
