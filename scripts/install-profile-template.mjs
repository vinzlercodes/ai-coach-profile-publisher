import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATE_FILES = [
  '.github/workflows/ai-coach-metrics.yml',
  'scripts/render-ai-coach-metrics.mjs',
  'scripts/render-ai-coach-metrics.test.mjs',
  'data/ai-coach-metrics.json',
  'assets/ai-coach-metrics.svg',
  'AI_COACH_README_SNIPPET.md',
];

function parseInstallArgs(argv) {
  const args = { profileRepo: undefined, force: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--profile-repo' && next) { args.profileRepo = next; i++; }
    else if (arg === '--force') args.force = true;
    else throw new Error(`Unknown or incomplete argument: ${arg}`);
  }
  if (!args.profileRepo) throw new Error('--profile-repo is required.');
  if (!fs.existsSync(args.profileRepo)) throw new Error(`Profile repo not found: ${args.profileRepo}`);
  return args;
}

export function installProfileTemplate(argv, stdout = process.stdout) {
  const args = parseInstallArgs(argv);
  const templateRoot = fileURLToPath(new URL('../templates/profile-repo/', import.meta.url));
  const existing = TEMPLATE_FILES
    .map(relativePath => path.join(args.profileRepo, relativePath))
    .filter(targetPath => fs.existsSync(targetPath));

  if (existing.length > 0 && !args.force) {
    throw new Error(`Refusing to overwrite existing files. Re-run with --force if intended:\n${existing.join('\n')}`);
  }

  for (const relativePath of TEMPLATE_FILES) {
    const sourcePath = path.join(templateRoot, relativePath);
    const targetPath = path.join(args.profileRepo, relativePath);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.copyFileSync(sourcePath, targetPath);
  }

  stdout.write([
    'Installed AI Coach profile template files.',
    '',
    'Next steps:',
    '1. Paste AI_COACH_README_SNIPPET.md into your profile README.md.',
    '2. Commit and push the copied files to your profile repository.',
    '3. Run `npm run publish` from this publisher repo.',
    '',
  ].join('\n'));
}
