---
name: Dependency Vulnerability Scanning
description: Continuously scan third-party dependencies for known vulnerabilities and block high/critical issues before merge.
tier: core
tags:
    - security
    - supply-chain
    - dependencies
    - npm
---

# Dependency Vulnerability Scanning

Frontend projects pull hundreds of transitive dependencies. A single vulnerable package can expose XSS, supply-chain compromise, or remote code execution. Scan
continuously and block dangerous versions before they reach production.

## When To Use

- Adding, upgrading or auditing third-party packages; setting up CI security gates.
- A CVE lands for anything in the dependency tree, or release hardening is due.

## Rules

- **Run automated scanning in CI.** `npm audit`, `npm audit --omit=dev`, Snyk, GitHub Dependabot, or GitLab Dependency Scanning on every PR and push to main.
- **Pin exact versions.** Use exact versions (`1.2.3`, not `^1.2.3`) for direct dependencies; commit `package-lock.json` or `yarn.lock` and never ignore it.
- **Block merge on critical/high vulnerabilities.** CI must fail if any dependency has a known critical or high-severity vulnerability with an available fix.
- **Review new dependencies before adding.** Every new package requires justification: maintenance status, license, bundle size, and security history.
- **Monitor transitive dependencies.** Vulnerabilities often live in nested `node_modules`, not top-level packages.
- **Update regularly, not reactively.** Schedule dependency updates (weekly or per sprint) instead of waiting for a CVE announcement.
- **Use allowlist/denylist for postinstall scripts.** Reject packages that run `postinstall` scripts unless explicitly approved.
- **Do not vendor or modify packages silently.** If you patch a vulnerability manually, document it with `overrides`/`resolutions` and a comment explaining why.
- **Generate an SBOM.** Produce a Software Bill of Materials (SPDX or CycloneDX) for every release and archive it with the build artifact.
- **Use Subresource Integrity (SRI).** For third-party scripts loaded from a CDN, add an `integrity` hash (`sha384-...`) so the browser refuses altered files.
- **Assess package reputation.** Before adding a dependency, check maintenance status, license, download count, open issues, and prior security advisories.

## Examples

### package.json with overrides

```json
{
    "dependencies": {
        "some-vulnerable-pkg": "2.4.1"
    },
    "overrides": {
        "some-vulnerable-pkg": "2.4.1"
    },
    "scripts": {
        "postinstall": "node -e \"console.log('no postinstall scripts allowed')\""
    }
}
```

### CI step (npm audit)

```yaml
- run: npm ci
- run: npm audit --audit-level=high
  # Fails CI on high/critical vulnerabilities
```

## Checkpoints

- [ ] `npm audit` (or equivalent) runs in CI on every PR and push to main.
- [ ] CI blocks merge when critical or high vulnerabilities are found with available fixes.
- [ ] `package-lock.json`/`yarn.lock` is committed and tracked in version control.
- [ ] Direct dependencies use pinned versions, not caret ranges.
- [ ] New dependencies are reviewed for maintenance, license, and security before merge.
- [ ] No unapproved `postinstall` scripts are present in dependencies.
- [ ] Dependency updates are scheduled regularly, not ad-hoc.
- [ ] An SBOM (SPDX/CycloneDX) is generated and archived for every release.
- [ ] Third-party CDN scripts carry Subresource Integrity (`integrity`) hashes.
- [ ] New dependencies pass a reputation review (maintenance, license, advisories).

## Done-when

- CI fails on a seeded high-severity vulnerability (verified), the lockfile is committed with pinned direct versions, and the latest release has an archived SBOM with SRI
  on all CDN scripts.
