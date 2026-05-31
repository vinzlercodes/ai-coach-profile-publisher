#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parsePublishArgs, parseRepository, validatePublishArgs } from './publish-profile-metrics.mjs';
import { runCli } from './cli.mjs';

assert.deepEqual(parseRepository('owner/repo'), { owner: 'owner', repo: 'repo' });
assert.throws(() => parseRepository('owner-only'), /owner\/repo/);

const repoDir = mkdtempSync(join(tmpdir(), 'ai-coach-repo-'));
const env = {
  AI_COACH_REPO_PATH: repoDir,
  AI_COACH_PROFILE_REPOSITORY: 'env-owner/env-repo',
  AI_COACH_PROFILE_TOKEN: 'token',
};

assert.deepEqual(parsePublishArgs([], env), {
  days: 30,
  owner: 'env-owner',
  repo: 'env-repo',
  eventType: 'ai-coach-metrics',
  dryRun: false,
  writeJson: undefined,
  aiCoachRepo: repoDir,
});

const cliArgs = parsePublishArgs(['--owner', 'cli-owner', '--repo', 'cli-repo', '--ai-coach-repo', '/tmp/coach'], env);
assert.equal(cliArgs.owner, 'cli-owner');
assert.equal(cliArgs.repo, 'cli-repo');
assert.equal(cliArgs.aiCoachRepo, '/tmp/coach');

const repoArg = parsePublishArgs(['--repository', 'arg-owner/arg-repo'], env);
assert.equal(repoArg.owner, 'arg-owner');
assert.equal(repoArg.repo, 'arg-repo');

assert.throws(() => validatePublishArgs(parsePublishArgs([], {}), {}), /AI_COACH_REPO_PATH/);
assert.doesNotThrow(() => validatePublishArgs(parsePublishArgs(['--dry-run'], env), env));
assert.throws(
  () => validatePublishArgs(parsePublishArgs([], { AI_COACH_REPO_PATH: repoDir }), { AI_COACH_REPO_PATH: repoDir }),
  /AI_COACH_PROFILE_REPOSITORY/
);

let help = '';
await runCli(['--help'], {}, { write: text => { help += text; } });
assert.match(help, /install-profile-template/);
