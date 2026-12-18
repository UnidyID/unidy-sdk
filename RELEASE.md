# Release Strategy

This document describes how releases are managed for `@unidy.io/sdk`.

## Branch Model

| Branch                           | Purpose                        | npm dist-tag                                           | Example version |
| -------------------------------- | ------------------------------ | ------------------------------------------------------ | --------------- |
| `master`                         | Next minor/major release       | `latest`                                               | `1.4.0`         |
| `X-Y-stable` (e.g. `1-3-stable`) | Patch releases for version X.Y | `latest` if >= current latest, otherwise `release-X.Y` | `1.3.1`         |

## How Releases Work

We use [Release Please](https://github.com/googleapis/release-please) to automate versioning and changelog generation based on [Conventional Commits](https://www.conventionalcommits.org/).

### Stable releases (from `master`)

1. Merge PRs with conventional commit messages (`feat:`, `fix:`, etc.) into `master`
2. Release Please automatically creates/updates a release PR that bumps the version and updates `CHANGELOG.md`
3. When the release PR is merged, Release Please creates a GitHub release and git tag
4. The `publish-stable` job publishes to npm with the `latest` tag
5. A maintenance branch (`X-Y-stable`) is automatically created from the release tag

### Patch releases (from `X-Y-stable` branches)

1. Cherry-pick or merge **only `fix:` commits** into the `X-Y-stable` branch
2. Release Please creates a release PR that bumps the patch version (e.g. `1.3.0` -> `1.3.1`)
3. When merged, the package is published to npm. If the version is >= the current `latest` on npm, it gets the `latest` tag; otherwise it gets the `release-X.Y` tag

### Pre-releases (from `master`)

Pre-releases are triggered manually via the GitHub Actions "Run workflow" button:

1. Go to Actions > Release > Run workflow
2. Select the release type: `alpha`, `beta`, or `next`
3. The workflow publishes a timestamped version (e.g. `1.4.0-alpha.20260223120000`) with the corresponding npm tag

## Maintenance Branches

### Automatic creation

When a new minor or major version is released from `master`, the CI automatically creates a maintenance branch named `X-Y-stable` (e.g. `1-3-stable` for v1.3.0). This branch is the home for all patch releases of that version.

### Manual creation (for existing releases)

For releases that predate this automation, create the branch manually:

```bash
# Create maintenance branch from the release tag
git checkout -b 1-3-stable @unidy.io/sdk-v1.3.0
git push origin 1-3-stable
```

---

**IMPORTANT: Only `fix:` commits are allowed on stable branches.**

Merging `feat:` or other non-fix conventional commits onto a stable branch will cause Release Please to bump the minor or major version, which breaks the maintenance branch's purpose. A `1-3-stable` branch should only ever produce `1.3.x` versions.

**Before merging to a stable branch, verify:**
- The commit message starts with `fix:` or `fix(scope):`
- The PR does not contain breaking changes (`BREAKING CHANGE` footer or `!` suffix)
- The change is a genuine bug fix, not a new feature

---

## `@unidy.io/sdk-react` and stable branches

`@unidy.io/sdk-react` is released from the same repository with its own Release Please setup (`release-please-config-react.json`, `.release-please-manifest-react.json`, `.github/workflows/release-please-react.yml`).

- It is pre-1.0, so it has **no maintenance branches of its own**. A react patch release can only come from an sdk `X-Y-stable` branch, using the react metadata (manifest, `package.json` version, `CHANGELOG.md`) that branch had when it was cut.
- On `master` the react workflow always runs. On `*-stable` branches it only runs when react files changed (`packages/sdk-react/**` or the react release config), so sdk-only backports do not wake it up.
- **Merge the react release PR before the sdk release PR** when both are pending. The stable branch is cut at the sdk release, so it then contains the latest react release. If the sdk release comes first, the branch is cut with a react manifest that is behind `master`.

### Repairing a stable branch whose react metadata is behind

This only matters when a react change (for example a `fix:` that touches `packages/sdk-react`) is pushed to a branch whose react manifest is older than the react release that already exists on `master`. Release Please then proposes a react version that was already published, because the newer release commit is not part of the branch history. Do not merge that release PR.

1. Copy `.release-please-manifest-react.json`, `packages/sdk-react/package.json` and `packages/sdk-react/CHANGELOG.md` from the latest react release tag (`git checkout @unidy.io/sdk-react-vX.Y.Z -- <files>`) and check that the rest of `packages/sdk-react` matches that tag (`git diff @unidy.io/sdk-react-vX.Y.Z -- packages/sdk-react`). Commit with `chore:`.
2. Add `"last-release-sha": "<sha of the branch head before that commit>"` at the top level of `release-please-config-react.json`, so only commits after it count for the next react release. Close the stale react release PR.
3. Once a react release has been published from that branch, remove `last-release-sha` again. Left in place it would put the already released commits into the next release.

## npm Dist-Tags

Install specific release channels:

```bash
# Latest stable release (highest published version)
npm install @unidy.io/sdk@latest

# Specific maintenance release (used when a newer version exists on latest)
npm install @unidy.io/sdk@release-1.3

# Pre-release channels
npm install @unidy.io/sdk@alpha
npm install @unidy.io/sdk@beta
npm install @unidy.io/sdk@next
```

## Common Tasks

### Ship a hotfix for an older version

```bash
# 1. Switch to the maintenance branch
git checkout 1-3-stable
git pull origin 1-3-stable

# 2. Create a fix branch
git checkout -b fix/issue-description

# 3. Make the fix, commit with fix: prefix
git commit -m "fix: resolve issue description"

# 4. Open a PR targeting the 1-3-stable branch
gh pr create --base 1-3-stable

# 5. After PR is merged, Release Please creates a release PR
# 6. Merge the release PR to publish 1.3.x to npm
```

### Backport a batch of fixes after a release

After a release from `master`, port every `fix:` commit that makes sense to the older stable branches (for example 1.15.0 -> `1-14-stable`, `1-13-stable`, `1-12-stable`).

1. List the candidates: `git log @unidy.io/sdk-vX.Y.Z..origin/master --no-merges`. Take only `fix:` commits. Skip `feat:`, `chore:` and anything that depends on a skipped feature.
2. For each stable branch, work in a separate worktree off `origin/X-Y-stable` and cherry-pick the commits in master order. Amend each commit message to the original subject without the `(#NNN)` suffix.
3. Resolve conflicts by hand:
   - generated files (`components.d.ts`, component `readme.md` tables): keep the branch's version and run `bun run build` in `packages/sdk` to regenerate them, then amend
   - files that do not exist on the branch (for example a locale added later) stay absent
   - take only the lines that belong to the fix; code around it can be older on the branch
4. Verify every branch before pushing: `bun run build` (and check `git status` shows no stale generated files), `bunx stencil test --spec`, `bun run biome check` on the changed files, and the e2e specs that cover the fixes.
5. Push each branch as a fast-forward of `origin/X-Y-stable` (or open a PR per branch if you want a review step), then check CI and the release PRs. Release Please should open one `sdk` patch release PR per branch and no react release PR. If a react release PR appears, see the section on `@unidy.io/sdk-react` above.

### Release a new minor version

1. Merge feature PRs (`feat:` commits) into `master`
2. Release Please will create a release PR bumping the minor version
3. Merge the release PR — this publishes to npm and auto-creates the `X-Y-stable` branch

### Check what version is published

```bash
# Latest stable
npm view @unidy.io/sdk version

# All published dist-tags
npm view @unidy.io/sdk dist-tags

# Specific maintenance line
npm view @unidy.io/sdk@release-1.3 version
```

## Configuration Files

| File                                         | Purpose                                                |
| -------------------------------------------- | ------------------------------------------------------ |
| `release-please-config.json`                 | Release Please package configuration                   |
| `.release-please-manifest.json`              | Tracks current version per package                     |
| `.github/workflows/release-please.yml`       | Release and publish workflow                           |
| `release-please-config-react.json`           | Release Please configuration for `@unidy.io/sdk-react` |
| `.release-please-manifest-react.json`        | Tracks the current `@unidy.io/sdk-react` version       |
| `.github/workflows/release-please-react.yml` | React release and publish workflow                     |