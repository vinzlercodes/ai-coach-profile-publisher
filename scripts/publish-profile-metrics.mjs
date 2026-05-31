import * as fs from 'node:fs';
import * as https from 'node:https';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  WORK_TYPES,
  buildProfileMetricsPayload,
  computeAgenticSdlcCoverage,
  groupScore,
  sanitizeProfileMetricsPayload,
} from './profile-metrics.mjs';

const DEFAULT_AI_COACH_REPO = '/Users/vin/Documents/Agent Projects/ai-engineering-coach';

function parseArgs(argv) {
  const args = {
    days: 30,
    owner: 'vinzlercodes',
    repo: 'vinzlercodes',
    eventType: 'ai-coach-metrics',
    dryRun: false,
    writeJson: undefined,
    aiCoachRepo: process.env.AI_COACH_REPO_PATH || DEFAULT_AI_COACH_REPO,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--days' && next) { args.days = Number.parseInt(next, 10); i++; }
    else if (arg === '--owner' && next) { args.owner = next; i++; }
    else if (arg === '--repo' && next) { args.repo = next; i++; }
    else if (arg === '--event-type' && next) { args.eventType = next; i++; }
    else if (arg === '--write-json' && next) { args.writeJson = next; i++; }
    else if (arg === '--ai-coach-repo' && next) { args.aiCoachRepo = next; i++; }
    else throw new Error(`Unknown or incomplete argument: ${arg}`);
  }
  if (!Number.isFinite(args.days) || args.days < 1 || args.days > 366) throw new Error('--days must be between 1 and 366');
  return args;
}

function moduleUrl(repoPath, relativePath) {
  return pathToFileURL(path.join(repoPath, relativePath)).href;
}

async function loadAiCoach(repoPath) {
  const [analyzerMod, parserMod, helpersMod] = await Promise.all([
    import(moduleUrl(repoPath, 'src/core/analyzer.ts')),
    import(moduleUrl(repoPath, 'src/core/parser.ts')),
    import(moduleUrl(repoPath, 'src/core/helpers.ts')),
  ]);
  return {
    Analyzer: analyzerMod.Analyzer,
    findLogsDirs: parserMod.findLogsDirs,
    parseAllLogs: parserMod.parseAllLogs,
    classifyWorkType: helpersMod.classifyWorkType,
    toDateStr: helpersMod.toDateStr,
  };
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function buildWindows(toDateStr, days, now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const currentStart = addDays(today, -(days - 1));
  const previousEnd = addDays(currentStart, -1);
  const previousStart = addDays(previousEnd, -(days - 1));
  return {
    current: { fromDate: toDateStr(currentStart.getTime()), toDate: toDateStr(today.getTime()) },
    previous: { fromDate: toDateStr(previousStart.getTime()), toDate: toDateStr(previousEnd.getTime()) },
  };
}

function fileExists(root, relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function scanWorkspaceSignals(workspaces) {
  let hasAgenticWorkflows = false;
  let hasWorkflows = false;
  let hasContextFiles = false;
  for (const workspace of workspaces.values()) {
    const root = workspace.path;
    if (!root || !fs.existsSync(root)) continue;
    hasAgenticWorkflows ||= fileExists(root, '.github/aw');
    hasWorkflows ||= fileExists(root, '.github/workflows');
    hasContextFiles ||= [
      '.github/copilot-instructions.md',
      '.github/instructions',
      '.github/prompts',
      '.github/agents',
      '.github/skills',
      'AGENTS.md',
      'CLAUDE.md',
    ].some(relativePath => fileExists(root, relativePath));
  }
  return { hasAgenticWorkflows, hasWorkflows, hasContextFiles };
}

function isSdlcTool(tool) {
  return /\b(github|gitnexus|git|pull|pr|issue|jira|linear|azure|devops|notion|slack)\b/i.test(tool);
}

function dateBounds(filter) {
  return {
    from: filter.fromDate ? new Date(`${filter.fromDate}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY,
    to: filter.toDate ? new Date(`${filter.toDate}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY,
  };
}

function buildWorkTypeDistribution(classifyWorkType, sessions, filter) {
  const distribution = Object.fromEntries(WORK_TYPES.map(workType => [workType, 0]));
  const { from, to } = dateBounds(filter);
  for (const session of sessions) {
    const ts = session.creationDate ?? session.lastMessageDate;
    if (ts === null || ts < from || ts > to) continue;
    const firstPrompt = session.requests[0]?.messageText ?? '';
    distribution[classifyWorkType(firstPrompt)]++;
  }
  return distribution;
}

function countSdlcTools(sessions, filter) {
  const { from, to } = dateBounds(filter);
  const tools = new Set();
  for (const session of sessions) {
    for (const request of session.requests) {
      if (request.timestamp === null || request.timestamp < from || request.timestamp > to) continue;
      for (const tool of request.toolsUsed) if (isSdlcTool(tool)) tools.add(tool.toLowerCase());
    }
  }
  return tools.size;
}

function buildPayload({ analyzer, sessions, workspaces, classifyWorkType, toDateStr, days }) {
  const { current, previous } = buildWindows(toDateStr, days);
  const currentStats = analyzer.getStats(current);
  const previousStats = analyzer.getStats(previous);
  const currentPatterns = analyzer.getAntiPatterns(current);
  const previousPatterns = analyzer.getAntiPatterns(previous);
  const configHealth = analyzer.getConfigHealth(current);
  const hasData = currentStats.totalRequests > 0;
  const sdlcCoverage = computeAgenticSdlcCoverage({
    workTypeDistribution: buildWorkTypeDistribution(classifyWorkType, sessions, current),
    mcpServerCount: countSdlcTools(sessions, current),
    ...scanWorkspaceSignals(workspaces),
  });

  return buildProfileMetricsPayload({
    generatedAt: new Date(),
    current: {
      fromDate: current.fromDate,
      toDate: current.toDate,
      requests: currentStats.totalRequests,
      antiPatternOccurrences: currentPatterns.totalOccurrences,
    },
    previous: {
      fromDate: previous.fromDate,
      toDate: previous.toDate,
      requests: previousStats.totalRequests,
      antiPatternOccurrences: previousPatterns.totalOccurrences,
    },
    promptQualityScore: hasData ? groupScore(currentPatterns.groupScores, 'prompt-quality') : 0,
    codeReviewVerificationScore: hasData ? groupScore(currentPatterns.groupScores, 'code-review') : 0,
    toolMasteryScore: hasData ? groupScore(currentPatterns.groupScores, 'tool-mastery') : 0,
    contextHealthScore: hasData ? configHealth.overallScore : 0,
    agenticSdlcCoverage: hasData ? sdlcCoverage : 0,
  });
}

function dispatchMetrics(args, payload, token) {
  const body = JSON.stringify({
    event_type: args.eventType,
    client_payload: sanitizeProfileMetricsPayload(payload),
  });
  return new Promise((resolve, reject) => {
    const request = https.request({
      hostname: 'api.github.com',
      path: `/repos/${encodeURIComponent(args.owner)}/${encodeURIComponent(args.repo)}/dispatches`,
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        'User-Agent': 'ai-coach-profile-publisher',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    }, response => {
      response.resume();
      response.on('end', () => {
        if (response.statusCode && response.statusCode >= 200 && response.statusCode < 300) resolve();
        else reject(new Error(`GitHub dispatch failed with HTTP ${response.statusCode}`));
      });
    });
    request.on('error', reject);
    request.write(body);
    request.end();
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const aiCoach = await loadAiCoach(args.aiCoachRepo);
  const dirs = aiCoach.findLogsDirs();
  if (dirs.length === 0) throw new Error('No AI coding session log directories found.');
  const parsed = aiCoach.parseAllLogs(dirs);
  const analyzer = new aiCoach.Analyzer(parsed.sessions, parsed.editLocIndex, parsed.workspaces);
  const payload = buildPayload({
    analyzer,
    sessions: parsed.sessions,
    workspaces: parsed.workspaces,
    classifyWorkType: aiCoach.classifyWorkType,
    toDateStr: aiCoach.toDateStr,
    days: args.days,
  });
  const json = `${JSON.stringify(payload, null, 2)}\n`;
  if (args.writeJson) {
    fs.mkdirSync(path.dirname(args.writeJson), { recursive: true });
    fs.writeFileSync(args.writeJson, json, 'utf8');
  }
  if (args.dryRun) {
    process.stdout.write(json);
    return;
  }
  const token = process.env.AI_COACH_PROFILE_TOKEN;
  if (!token) throw new Error('AI_COACH_PROFILE_TOKEN is required to dispatch profile metrics.');
  await dispatchMetrics(args, payload, token);
  console.log(`Dispatched ${args.eventType} to ${args.owner}/${args.repo}`);
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
