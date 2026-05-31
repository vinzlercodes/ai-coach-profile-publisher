# AI Coach Profile Publisher

Local-only publisher for sanitized AI Engineering Coach metrics on the `vinzlercodes/vinzlercodes` profile README.

This repo does not store prompts, workspace names, file paths, model names, or anti-pattern details. It reads a local AI Engineering Coach checkout, computes aggregate scores, and sends only sanitized JSON to the profile repo via `repository_dispatch`.

## Setup

Repo location:

```bash
cd "/Users/vin/Documents/Agent Projects/ai-coach-profile-publisher"
```

1. Install deps:

   ```bash
   npm install
   ```

2. Keep AI Engineering Coach checkout updated separately:

   ```bash
   cd "/Users/vin/Documents/Agent Projects/ai-engineering-coach"
   git pull
   npm install
   ```

3. Create a GitHub fine-grained token:

   - Repository access: `vinzlercodes/vinzlercodes`
   - Permission: `Contents: Read and write`

4. Export local config:

   ```bash
   export AI_COACH_PROFILE_TOKEN="github_pat_..."
   export AI_COACH_REPO_PATH="/Users/vin/Documents/Agent Projects/ai-engineering-coach"
   ```

## Run

Dry-run:

```bash
npm run dry-run
```

Dispatch real update:

```bash
npm run publish
```

## Schedule With launchd

Copy and edit the example plist:

```bash
mkdir -p ~/Library/LaunchAgents
cp scripts/com.ai-coach-profile-publisher.plist.example ~/Library/LaunchAgents/com.ai-coach-profile-publisher.plist
```

Replace `AI_COACH_PROFILE_TOKEN` in the copied plist, then load:

```bash
launchctl load ~/Library/LaunchAgents/com.ai-coach-profile-publisher.plist
launchctl start com.ai-coach-profile-publisher
```

Logs:

```bash
tail -f /tmp/ai-coach-profile-publisher.out.log
tail -f /tmp/ai-coach-profile-publisher.err.log
```
