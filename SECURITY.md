# Security Policy

## Reporting a Vulnerability

Please report security issues privately by opening a GitHub security advisory on the repository, or by contacting the maintainer through GitHub.

Do not open public issues for token leaks, private data exposure, or workflow abuse paths.

## Supported Versions

Only the latest `main` branch is supported before the first stable release.

## Security Model

- GitHub tokens must remain local and must not be committed.
- The publisher dispatches sanitized aggregate JSON only.
- Profile repo workflows should run with `contents: write` and no broader permissions.
- Template install never edits README automatically.
