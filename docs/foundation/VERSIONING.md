# Versioning

The framework follows Semantic Versioning.

- MAJOR: incompatible framework changes
- MINOR: backward-compatible capabilities
- PATCH: fixes and clarifications

## Release procedure

1. Describe the work in `CHANGELOG.md` under a `## X.Y.Z (unreleased)` heading
   at the top, where `X.Y.Z` is the version this work deserves per the rules
   above (the human picks the level; several pending sections are allowed —
   newest first, strictly descending).
2. Run `npm run release -- --dry-run` to preview, then `npm run release`.
   The script stamps every pending section with the release date, bumps
   `package.json` to the topmost version, and commits + tags `vX.Y.Z`.
3. Push with tags: `git push --follow-tags origin main`.
