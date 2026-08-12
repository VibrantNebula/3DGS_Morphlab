# Releasing Morph Lab

This runbook is for maintainers with permission to merge release changes, create Git tags and GitHub releases, and manage the production deployment. Morph Lab is currently private in `package.json`; releases publish source and release notes, not an npm package.

## Version Policy

Use Semantic Versioning:

- patch: backward-compatible fixes and documentation-only releases;
- minor: new functionality and, before `1.0.0`, clearly documented breaking changes; and
- major: stable-contract breaking changes after `1.0.0`.

The release tag must be `v<package version>`, for example `v0.9.0`. Do not reuse or move a published tag.

## Prepare the Release

1. Start from the intended release branch with a clean working tree and current remote state.
2. Confirm required pull requests are merged and CI is green.
3. Review `CHANGELOG.md`; keep only unreleased work under `Unreleased`.
4. Set the package and lockfile version together:

```bash
npm version 0.9.0 --no-git-tag-version
```

5. Add a `## 0.9.0 - YYYY-MM-DD` changelog heading and move the release entries beneath it.
6. Reinstall and run the release checks:

```bash
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
npm run build:vercel
```

7. Complete the browser, asset, and deployment gates in [docs/release-readiness.md](./docs/release-readiness.md).
8. Open and merge a release pull request containing the version and changelog changes. Do not tag an unmerged or unvalidated working tree.

`npm run build:vercel` regenerates the hosted catalog. Review that generated file before the release commit if it changes. A successful build does not verify that remote Blob objects exist.

## Tag and Publish

After the release pull request is merged, check out the exact validated release commit and verify that `package.json`, `package-lock.json`, and `CHANGELOG.md` agree.

```bash
git tag -a v0.9.0 -m "Morph Lab v0.9.0"
git push origin v0.9.0
```

Create a GitHub release from the annotated tag. Use the matching changelog section as the basis for release notes, including breaking changes, known limitations, and asset/deployment prerequisites. Do not attach scene data unless redistribution rights were explicitly verified.

## Deploy and Verify

Deployment is a separate maintainer action; creating a tag does not imply that CI deploys production.

1. Confirm the production project has the intended `VERCEL_BLOB_PUBLIC_BASE_URL` and no client-exposed secret values.
2. Confirm every catalog object exists in Blob before deploying.
3. Deploy the tagged source through the approved Vercel project workflow.
4. Verify the displayed version, production catalog, representative scenes, browser console, and Network panel from a clean session.
5. Record any known deployment-specific limitation in the GitHub release.

## Failed Release or Rollback

Do not move or delete a public release tag to hide a bad release. Mark the GitHub release as affected, restore the last known-good deployment through the hosting provider, and prepare a new patch release with a new version and tag. Revoke and rotate any credential that may have been exposed before publishing follow-up details.
