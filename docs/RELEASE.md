# Release Guide

This project is GitHub-only for v1. There is no npm publishing step.

## Checklist

1. Run tests:

   ```bash
   npm test
   ```

2. Run a local dry run against Microsoft AI Engineer Coach:

   ```bash
   npm run dry-run -- --ai-coach-repo "$AI_COACH_REPO_PATH"
   ```

3. Install the template into a temporary repo and run the renderer test:

   ```bash
   mkdir -p /tmp/profile-repo
   npm run install-profile-template -- --profile-repo /tmp/profile-repo
   node /tmp/profile-repo/scripts/render-ai-coach-metrics.test.mjs
   ```

4. Update `CHANGELOG.md`.
5. Tag the release:

   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```

6. Create a GitHub release from the tag with the changelog notes.
