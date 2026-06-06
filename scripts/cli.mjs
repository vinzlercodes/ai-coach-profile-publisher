#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import { installProfileTemplate } from './install-profile-template.mjs';
import { runPublish } from './publish-profile-metrics.mjs';

const HELP = `ai-coach-profile-publisher

Commands:
  publish --owner OWNER --repo REPO --ai-coach-repo PATH [--workspace LABEL=WORKSPACE_ID]
  dry-run --ai-coach-repo PATH [--workspace LABEL=WORKSPACE_ID]
  install-profile-template --profile-repo PATH [--force]

Environment:
  AI_COACH_PROFILE_TOKEN       GitHub token used by publish
  AI_COACH_PROFILE_REPOSITORY  Target profile repo in owner/repo format
  AI_COACH_REPO_PATH           Local Microsoft AI Engineer Coach checkout
  AI_COACH_PROFILE_WORKSPACES  Comma-separated LABEL=WORKSPACE_ID context rows
`;

export async function runCli(argv, env = process.env, stdout = process.stdout) {
  const [command, ...rest] = argv;
  if (!command || command === '--help' || command === '-h') {
    stdout.write(HELP);
    return;
  }
  if (command === 'publish') {
    await runPublish(rest, env, stdout);
    return;
  }
  if (command === 'dry-run') {
    await runPublish(['--dry-run', ...rest], env, stdout);
    return;
  }
  if (command === 'install-profile-template') {
    installProfileTemplate(rest, stdout);
    return;
  }
  throw new Error(`Unknown command: ${command}`);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  runCli(process.argv.slice(2)).catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
