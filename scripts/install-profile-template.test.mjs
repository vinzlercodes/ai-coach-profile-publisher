#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installProfileTemplate } from './install-profile-template.mjs';

const profileRepo = mkdtempSync(join(tmpdir(), 'profile-repo-'));
let output = '';
installProfileTemplate(['--profile-repo', profileRepo], { write: text => { output += text; } });

for (const relativePath of [
  '.github/workflows/ai-coach-metrics.yml',
  'scripts/render-ai-coach-metrics.mjs',
  'scripts/render-ai-coach-metrics.test.mjs',
  'data/ai-coach-metrics.json',
  'assets/ai-coach-metrics.svg',
  'AI_COACH_README_SNIPPET.md',
]) {
  assert.equal(existsSync(join(profileRepo, relativePath)), true, relativePath);
}
assert.match(output, /Installed AI Coach profile template files/);
assert.match(readFileSync(join(profileRepo, 'AI_COACH_README_SNIPPET.md'), 'utf8'), /AI Engineering Coach Metrics/);

assert.throws(
  () => installProfileTemplate(['--profile-repo', profileRepo], { write() {} }),
  /Refusing to overwrite/
);

assert.doesNotThrow(() => installProfileTemplate(['--profile-repo', profileRepo, '--force'], { write() {} }));
