# Checklist: Before Release

Run through before deploying to production. Assumed done:
`checklists/before-pr.md` merged and green.

## Release readiness

- [ ] Production-review pass completed (`skills/quality/production-review`)
      — findings fixed or explicitly accepted with a recorded risk.
- [ ] Release scope is stated: what ships, what is flag-gated/hidden, what
      was deliberately postponed.
- [ ] Changelog/version bumped per project convention; breaking changes
      called out for consumers.

## Environment & config

- [ ] Environment variables verified for the TARGET environment (staging
      values in prod are the classic outage); no secrets in client bundles
      (`NEXT_PUBLIC_` audit for Next.js).
- [ ] Feature flags default states correct for production.
- [ ] third-party keys/domains (analytics, CDN, image hosts) whitelisted
      for the prod domain.

## Verification

- [ ] Full suite green against the production build, not dev.
- [ ] Critical user flows walked in staging (login → core action → paywall
      or key path), including error paths.
- [ ] Monitoring/alerting live: error tracker receives a test event;
      deploy day is the wrong day to discover errors are invisible.
- [ ] Core Web Vitals / bundle size vs previous release — no unexplained
      regression.

## Safety net

- [ ] Rollback plan exists and is one command/step — verified on this
      release, not assumed from the last one.
- [ ] DB/schema migrations (if any) are backward-compatible with the
      previous app version.
- [ ] Release window and who-is-on-call communicated; feature flags can
      disable the risky paths without a redeploy.
