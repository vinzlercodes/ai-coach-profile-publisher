# Contributing

Thanks for improving AI Coach Profile Publisher.

## Local Setup

```bash
npm install
npm test
```

For end-to-end dry runs, clone Microsoft AI Engineer Coach and pass its path:

```bash
npm run dry-run -- --ai-coach-repo "/absolute/path/to/AI-Engineering-Coach"
```

## Pull Requests

- Keep the publisher local-only and privacy-preserving.
- Do not add telemetry.
- Do not commit tokens, local paths, session logs, prompts, or generated private metrics.
- Add or update tests for CLI behavior, template copying, renderer behavior, and metric sanitization.
- Keep profile repo templates dependency-free unless there is a strong reason.

## Development Notes

The publisher repo owns the CLI and template files. The user's profile repository owns generated `data/ai-coach-metrics.json` and `assets/ai-coach-metrics.svg` after install.
