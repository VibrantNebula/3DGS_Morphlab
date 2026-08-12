# Contributing

Thanks for contributing to Morph Lab. By participating, you agree to follow the [Code of Conduct](./CODE_OF_CONDUCT.md). Report security issues through the private process in [SECURITY.md](./SECURITY.md), not through a public issue.

## Before You Start

1. Search existing issues and pull requests for related work.
2. Open an issue before a large behavioral change or a change to asset/deployment policy.
3. Keep each branch and pull request focused on one problem.
4. Confirm that any assets, screenshots, recordings, or sample data you add can be redistributed.

XR is deferred from the public v1 scope. Existing XR code may need to remain buildable, but new XR features are not part of the current acceptance baseline unless maintainers explicitly agree to the work first.

## Local Setup

Use Node.js 20 or newer and install the locked dependency graph:

```bash
npm ci
cp .env.example .env
npm run dev
```

Use `npm install` only when intentionally updating dependencies and include the resulting `package.json` and `package-lock.json` changes together. Morph Lab uses bring-your-own scene assets; follow [docs/setup.md](./docs/setup.md) before diagnosing scene-load failures.

## Engineering Guidelines

- Keep TypeScript strict and avoid `any` unless an external boundary makes it unavoidable.
- Keep UI declarative. Services own catalog and control logic; rendering components own Three and Spark mutation.
- Preserve renderer ownership: normally one base scene, with source and target both mounted only during a morph.
- Dispose replaced scene resources exactly once and ignore stale asynchronous load callbacks.
- Avoid allocations and React state writes in frame callbacks.
- Keep configuration failures explicit and actionable.
- Keep local and hosted asset profiles distinct. Do not silently fall back from a missing hosted asset to a machine-local file.
- Do not add scene binaries without reviewing license terms, repository size, and host limits.
- Update public documentation when controls, configuration, setup, or deployment behavior changes.

For fractal changes, follow the existing contracts and tests in the fractal modules and their dedicated documentation. Do not duplicate effect IDs or parameter bounds in UI code.

## Validation

Run the same checks required by CI:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Also run `npm run build:vercel` when changing scene catalogs, asset selection, environment handling, or deployment documentation. Manually exercise the affected browser workflow with assets you are authorized to use.

Camera/timeline changes should also follow [docs/qa-testing.md](./docs/qa-testing.md), including
the `?qa=1` browser bridge when the change affects live camera authoring or playback.

GitHub Actions runs install, typecheck, lint, tests, and the production build on pull requests and pushes. A pull request should not be merged while a required check is failing. If a check is unrelated or flaky, describe the evidence in the pull request instead of bypassing it silently.

## Pull Requests

- Use a concise imperative title, for example `fix: reject duplicate scene ids`.
- Explain the problem, the behavior change, and how it was tested.
- Link the relevant issue when one exists.
- Include screenshots or recordings for visible UI changes, using only content you can share.
- Call out catalog, asset-hosting, migration, compatibility, and performance implications.
- Keep generated files and unrelated formatting changes out of the pull request.

Maintainers may ask for a smaller change, additional tests, or proof that an asset can be redistributed before merging.

## Releases

Maintainers follow [RELEASING.md](./RELEASING.md). Contributors should add user-visible changes to the `Unreleased` section of [CHANGELOG.md](./CHANGELOG.md) when a pull request changes behavior that users or integrators need to know about.
