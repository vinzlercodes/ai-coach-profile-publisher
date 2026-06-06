# AI Coach Profile Publisher

Publish sanitized Microsoft AI Engineer Coach metrics to your GitHub profile README.

This project is a local-only companion for [Microsoft AI Engineer Coach](https://github.com/microsoft/AI-Engineering-Coach). It reads your local AI Engineer Coach checkout, computes public aggregate metrics, and dispatches only sanitized JSON to your GitHub profile repository. The profile repo workflow renders the metrics into an SVG card.

It does not upload prompts, file paths, model names, screenshots, or anti-pattern details. It publishes only configured workspace display labels, not raw private workspace paths.

## What You Get

- A local publisher CLI for sanitized metrics.
- A profile repo template with GitHub Actions workflow, SVG renderer, seed data, and README snippet.
- A conservative installer that copies template files into your profile repo but does not edit your README.
- Optional macOS `launchd` scheduling example.

## Prerequisites

- Node.js 20 or newer.
- A local checkout of Microsoft AI Engineer Coach.
- A GitHub profile repository such as `your-user/your-user`.
- A fine-grained GitHub token with access to the profile repo and `Contents: Read and write`.

## Install

```bash
git clone https://github.com/vinzlercodes/ai-coach-profile-publisher.git
cd ai-coach-profile-publisher
npm install
```

Clone and install Microsoft AI Engineer Coach separately:

```bash
git clone https://github.com/microsoft/AI-Engineering-Coach.git
cd AI-Engineering-Coach
npm install
```

## Configure

Create local env vars in your shell or copy `.env.example` into your own private env file:

```bash
export AI_COACH_PROFILE_TOKEN="github_pat_..."
export AI_COACH_PROFILE_REPOSITORY="your-user/your-user"
export AI_COACH_REPO_PATH="/absolute/path/to/AI-Engineering-Coach"
export AI_COACH_PROFILE_WORKSPACES="ai-coach-profile-publisher,DecisionRisk,Open_Prior_Auth_Workbench=Doctor,codex-telegram-remote=hermes"
```

Config precedence is CLI args over env vars.

By default, context rows track:

- `ai-coach-profile-publisher` -> `ai-coach-profile-publisher`
- `DecisionRisk` -> `DecisionRisk`
- `Open_Prior_Auth_Workbench` -> `Doctor`
- `codex-telegram-remote` -> `hermes`

Add or override future workspaces with repeated CLI args or env config:

```bash
npm run dry-run -- --ai-coach-repo "$AI_COACH_REPO_PATH" --workspace LABEL=WORKSPACE_ID --workspace another-project
```

Bare workspace values use the same public display label and AI Coach workspace lookup ID.

## Install Profile Repo Template

Run this from the publisher repo:

```bash
npm run install-profile-template -- --profile-repo "/absolute/path/to/your-profile-repo"
```

This copies:

- `.github/workflows/ai-coach-metrics.yml`
- `scripts/render-ai-coach-metrics.mjs`
- `scripts/render-ai-coach-metrics.test.mjs`
- `data/ai-coach-metrics.json`
- `assets/ai-coach-metrics.svg`
- `AI_COACH_README_SNIPPET.md`

Paste the contents of `AI_COACH_README_SNIPPET.md` into your profile repo `README.md`, then commit and push those copied files.

If the files already exist, the installer refuses to overwrite. Use `--force` only when you mean to replace them:

```bash
npm run install-profile-template -- --profile-repo "/absolute/path/to/your-profile-repo" --force
```

## Run

Dry-run locally:

```bash
npm run dry-run -- --ai-coach-repo "$AI_COACH_REPO_PATH"
```

Dispatch to GitHub:

```bash
npm run publish
```

Equivalent explicit form:

```bash
npm run publish -- --owner your-user --repo your-user --ai-coach-repo "/absolute/path/to/AI-Engineering-Coach"
```

After dispatch, the profile repo workflow updates `data/ai-coach-metrics.json` and `assets/ai-coach-metrics.svg`, then commits the result.

## CLI

```bash
npm run publish -- --owner OWNER --repo REPO --ai-coach-repo PATH
npm run dry-run -- --ai-coach-repo PATH
npm run install-profile-template -- --profile-repo PATH
```

Common options:

- `--repository owner/repo`
- `--days 30`
- `--event-type ai-coach-metrics`
- `--write-json out/metrics.json`
- `--workspace LABEL=WORKSPACE_ID`
- `--force` for template install overwrites

## Schedule With launchd

macOS users can adapt the example:

```bash
mkdir -p ~/Library/LaunchAgents
cp scripts/com.ai-coach-profile-publisher.plist.example ~/Library/LaunchAgents/com.ai-coach-profile-publisher.plist
```

Edit paths and env vars in the copied plist, then load:

```bash
launchctl load ~/Library/LaunchAgents/com.ai-coach-profile-publisher.plist
launchctl start com.ai-coach-profile-publisher
```

Logs:

```bash
tail -f /tmp/ai-coach-profile-publisher.out.log
tail -f /tmp/ai-coach-profile-publisher.err.log
```

## Troubleshooting

- `AI_COACH_REPO_PATH or --ai-coach-repo is required`: set the path to your local Microsoft AI Engineer Coach checkout.
- `AI_COACH_PROFILE_REPOSITORY or --owner and --repo are required`: set the target profile repository.
- `AI_COACH_PROFILE_TOKEN is required`: export a fine-grained GitHub token before publishing.
- Dispatch succeeds but README does not update: confirm the profile repo template files are committed on the default branch.
- Workflow says no changes: metrics matched the existing JSON/SVG.

## Privacy

The publisher sends only the sanitized schema in `data/ai-coach-metrics.json`. It strips private fields and only includes dates, request counts, anti-pattern counts, aggregate scores, configured workspace display labels, and compact context config signals.

## Disclaimer

This project is an independent companion tool. It is not affiliated with, endorsed by, or maintained by Microsoft.
