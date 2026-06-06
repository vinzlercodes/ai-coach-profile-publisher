export const WORK_TYPES = ['feature', 'bug fix', 'refactor', 'code review', 'docs', 'test', 'style', 'config', 'other'];

export const METRIC_KEYS = [
  'aiPracticeScore',
  'antiPatternRate',
  'antiPatternResolutionRate',
  'contextHealthScore',
  'contextQualityScore',
  'promptQualityScore',
  'codeReviewVerificationScore',
  'toolMasteryScore',
  'agenticSdlcCoverage',
];

const CONTEXT_VERDICTS = new Set(['optimal', 'degraded', 'limited', 'no data']);

export function clampScore(value) {
  if (!Number.isFinite(Number(value))) return 0;
  return Math.max(0, Math.min(100, Math.round(Number(value))));
}

function clampPercent(value) {
  if (!Number.isFinite(Number(value))) return 0;
  return Math.round(Math.max(0, Math.min(100, Number(value))) * 10) / 10;
}

export function cleanRate(value) {
  if (!Number.isFinite(Number(value))) return 0;
  return Math.round(Math.max(0, Number(value)) * 10) / 10;
}

export function antiPatternRatePer100(occurrences, requests) {
  if (!Number.isFinite(Number(occurrences)) || !Number.isFinite(Number(requests)) || Number(requests) <= 0) return 0;
  return Math.round((Math.max(0, Number(occurrences)) / Number(requests)) * 1000) / 10;
}

export function computeAntiPatternResolutionRate(currentRate, previousRate) {
  if (previousRate <= 0) return currentRate <= 0 ? 100 : 0;
  return clampScore(((previousRate - currentRate) / previousRate) * 100);
}

function cleanWindow(window = {}) {
  return {
    fromDate: String(window.fromDate ?? ''),
    toDate: String(window.toDate ?? ''),
    requests: Math.max(0, Math.round(Number(window.requests ?? 0))),
    antiPatternOccurrences: Math.max(0, Math.round(Number(window.antiPatternOccurrences ?? 0))),
  };
}

function antiPatternInverseScore(current, currentRate) {
  if (current.requests <= 0) return 20;
  return clampScore(100 - currentRate * 3 + Math.max(0, currentRate - 10) * 2);
}

function cleanContextHealthWorkspace(value = {}) {
  const verdict = String(value.verdict ?? 'no data');
  const contextManagementScore = clampScore(value.contextManagementScore ?? value.contextHealthScore);
  return {
    workspaceName: String(value.workspaceName ?? ''),
    lookupWorkspaceId: String(value.lookupWorkspaceId ?? value.workspaceName ?? ''),
    contextHealthScore: contextManagementScore,
    contextManagementScore,
    contextQualityScore: clampScore(value.contextQualityScore),
    agenticReadinessScore: clampScore(value.agenticReadinessScore),
    instructionQualityScore: clampScore(value.instructionQualityScore),
    progressiveDisclosureScore: clampScore(value.progressiveDisclosureScore),
    verdict: CONTEXT_VERDICTS.has(verdict) ? verdict : 'no data',
    avgUtilization: clampPercent(value.avgUtilization),
    peakUtilization: clampPercent(value.peakUtilization),
    compactions: Math.max(0, Math.round(Number(value.compactions ?? 0))),
    requestsWithTokens: Math.max(0, Math.round(Number(value.requestsWithTokens ?? 0))),
    configFiles: Math.max(0, Math.round(Number(value.configFiles ?? 0))),
    hasInstructions: Boolean(value.hasInstructions),
    hasPrompts: Boolean(value.hasPrompts),
    hasAgents: Boolean(value.hasAgents),
    hasSkills: Boolean(value.hasSkills),
    hasHooks: Boolean(value.hasHooks),
  };
}

function cleanContextHealthWorkspaces(value) {
  if (!Array.isArray(value)) return [];
  return value.map(cleanContextHealthWorkspace).filter(workspace => workspace.workspaceName);
}

function weightedContextHealthScore(workspaces, fallback) {
  if (workspaces.length === 0) return clampScore(fallback);
  const totalWeight = workspaces.reduce((sum, workspace) => sum + workspace.requestsWithTokens, 0);
  if (totalWeight > 0) {
    return clampScore(workspaces.reduce(
      (sum, workspace) => sum + workspace.contextHealthScore * workspace.requestsWithTokens,
      0,
    ) / totalWeight);
  }
  return clampScore(workspaces.reduce((sum, workspace) => sum + workspace.contextHealthScore, 0) / workspaces.length);
}

function weightedContextQualityScore(workspaces, fallback) {
  if (workspaces.length === 0) return clampScore(fallback);
  const totalWeight = workspaces.reduce((sum, workspace) => sum + workspace.requestsWithTokens, 0);
  if (totalWeight > 0) {
    return clampScore(workspaces.reduce(
      (sum, workspace) => sum + workspace.contextQualityScore * workspace.requestsWithTokens,
      0,
    ) / totalWeight);
  }
  return clampScore(workspaces.reduce((sum, workspace) => sum + workspace.contextQualityScore, 0) / workspaces.length);
}

export function sanitizeProfileMetricsPayload(value = {}) {
  const metrics = value.metrics ?? {};
  const contextHealthWorkspaces = cleanContextHealthWorkspaces(value.contextHealthWorkspaces);
  return {
    schemaVersion: 1,
    generatedAt: typeof value.generatedAt === 'string' ? value.generatedAt : new Date().toISOString(),
    current: cleanWindow(value.current),
    previous: cleanWindow(value.previous),
    metrics: Object.fromEntries(METRIC_KEYS.map(key => [
      key,
      key === 'antiPatternRate' ? cleanRate(metrics[key]) : clampScore(metrics[key]),
    ])),
    contextHealthWorkspaces,
  };
}

export function buildProfileMetricsPayload(input) {
  const current = cleanWindow(input.current);
  const previous = cleanWindow(input.previous);
  const contextHealthWorkspaces = cleanContextHealthWorkspaces(input.contextHealthWorkspaces);
  const currentRate = antiPatternRatePer100(current.antiPatternOccurrences, current.requests);
  const previousRate = antiPatternRatePer100(previous.antiPatternOccurrences, previous.requests);
  const resolution = computeAntiPatternResolutionRate(currentRate, previousRate);
  const antiPatternScore = antiPatternInverseScore(current, currentRate);
  const metrics = {
    aiPracticeScore: 0,
    antiPatternRate: currentRate,
    antiPatternResolutionRate: resolution,
    contextHealthScore: weightedContextHealthScore(contextHealthWorkspaces, input.contextHealthScore),
    contextQualityScore: weightedContextQualityScore(contextHealthWorkspaces, input.contextQualityScore),
    promptQualityScore: clampScore(input.promptQualityScore),
    codeReviewVerificationScore: clampScore(input.codeReviewVerificationScore),
    toolMasteryScore: clampScore(input.toolMasteryScore),
    agenticSdlcCoverage: clampScore(input.agenticSdlcCoverage),
  };
  metrics.aiPracticeScore = clampScore((
    metrics.promptQualityScore +
    metrics.codeReviewVerificationScore +
    metrics.toolMasteryScore +
    metrics.contextHealthScore +
    metrics.agenticSdlcCoverage +
    antiPatternScore +
    metrics.antiPatternResolutionRate
  ) / 7);
  return sanitizeProfileMetricsPayload({
    schemaVersion: 1,
    generatedAt: input.generatedAt instanceof Date ? input.generatedAt.toISOString() : input.generatedAt,
    current,
    previous,
    metrics,
    contextHealthWorkspaces,
  });
}

function diversityBonus(count) {
  if (count >= 5) return 10;
  if (count >= 3) return 5;
  return 0;
}

function mcpBonus(count) {
  if (count >= 3) return 15;
  if (count >= 1) return 10;
  return 0;
}

export function computeAgenticSdlcCoverage(input) {
  const total = Object.values(input.workTypeDistribution).reduce((sum, count) => sum + count, 0);
  if (total === 0) return 0;
  const activeWorkTypes = Object.values(input.workTypeDistribution).filter(count => count > 0).length;
  return clampScore(
    (input.workTypeDistribution['code review'] > 0 ? 15 : 0) +
    (input.workTypeDistribution.test > 0 ? 15 : 0) +
    (input.workTypeDistribution.docs > 0 ? 10 : 0) +
    (input.workTypeDistribution.config > 0 ? 10 : 0) +
    diversityBonus(activeWorkTypes) +
    mcpBonus(input.mcpServerCount) +
    (input.hasAgenticWorkflows ? 15 : 0) +
    (input.hasWorkflows ? 10 : 0) +
    (input.hasContextFiles ? 10 : 0)
  );
}

export function groupScore(scores, group, fallback = 0) {
  return scores.find(score => score.group === group)?.score ?? fallback;
}
