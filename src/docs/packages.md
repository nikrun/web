# Packages

Nikrun uses a decentralized, source-first package model that requires no central package registry. Dependencies are declared directly in `nik.yaml` and can reference local directories, Git repositories, or static archive URLs. Resolved versions and SHA-256 checksums are pinned in `nik.lock` for reproducible builds across machines and CI.

<NikDocMedia id="packages" />

## Declaration

Add packages under `dependencies:` (or platform/profile-specific `dependencies:` sections) in `nik.yaml`:

```yaml
dependencies:
  # 1. Local directory (unpublished library or workspace sibling)
  my-utils: ../my-utils

  # 2. Git repository URL + '@<semver>', '@<commit>', '@<branch>' or '@<tag>'
  lsp-protocol: https://github.com/nikrun/lsp-protocol@^0.2.0
  pinned-lib: https://codeberg.org/example/fpc-lib@4f025e77
  tracked-lib: https://github.com/nikrun/pascaline@main
  tagged-lib: https://github.com/example/mylib@2.4-stable

  # 3. Direct archive (.zip / .tar.gz / .tgz) — remote URL or local file
  vendor-sdk: https://packages.example.com/pascal/vendor-sdk-2.1.0.zip
  local-bundle: ./vendor/bundle-1.0.0.zip

  # 4. Expanded mapping (monorepo subpath, legacy repo without nik.yaml, or local override)
  legacy-lib:
    url: https://github.com/example/legacy-pascal
    version: ~1.4.0
    unitPaths: [Source, Source/Common]

  monorepo-pkg:
    url: https://github.com/nikrun/cli
    version: ^0.1.0
    subpath: lsp-protocol

  mormot2:
    url: https://github.com/synopse/mORMot2
    tag: 2.4-stable
    unitPaths: [src/core, src/net]
    includePaths: [src]
    includePathsFromUnitPaths: true   # default: unitPaths are also added to -Fi (before includePaths, deduplicated)

  dev-override:
    url: https://github.com/nikrun/lsp-protocol
    path: ../lsp-protocol
```

### Source Kinds

`nik` determines the dependency kind strictly from the prefix and suffix:

| Kind | Prefix | Suffix | Notes |
| :--- | :--- | :--- | :--- |
| Local path | `./`<br>`../`<br>`/`<br>`\`<br>`<Drive>:` | *(directory)* | Compiled directly from disk; not written to `nik.lock`. |
| Local archive | `./`<br>`../`<br>`/`<br>`\`<br>`<Drive>:` | `.zip`<br>`.tar.gz`<br>`.tgz` | Extracted to the package cache and SHA-256 recorded in `nik.lock`. |
| Git repository | `https://`<br>`http://`<br>`ssh://`<br>`file:///` | `@<semver>`<br>`@<commit>`<br>`@<branch>`<br>`@<tag>` | Any branch or tag is pinned to its resolved commit in `nik.lock`; see [Branch](#branch) and [Tag](#tag). |
| Remote archive | `https://`<br>`http://`<br>`ssh://`<br>`file:///` | `.zip`<br>`.tar.gz`<br>`.tgz` | Downloaded to the package cache and SHA-256 recorded in `nik.lock`. |

#### Local path

A directory on disk, such as an unpublished library or a sibling project in your workspace. It is compiled directly from its location, so edits take effect immediately. Nothing is cached, and the dependency is not written to `nik.lock`.

```yaml
dependencies:
  my-utils: ../my-utils
```

Use it while developing a package next to the application that uses it. To apply the same idea to a package that other dependencies pull in, see [Transitive Local Overrides](#transitive-local-overrides).

#### Local archive

A `.zip`, `.tar.gz` or `.tgz` file on disk, for example a vendored SDK checked into your repository. `nik` extracts it to the package cache and records its SHA-256 checksum in `nik.lock`.

```yaml
dependencies:
  local-bundle: ./vendor/bundle-1.0.0.zip
```

#### Git repository

A repository URL followed by `@` and a selector that says which revision to use: a SemVer tag (`@^0.2.0`), a commit hash (`@4f025e77`), a branch (`@main`), or a non-SemVer tag (`@2.4-stable`). `nik` resolves the selector to a concrete commit and pins it in `nik.lock`. Use the mapping form (`version:`, `rev:`, `branch:`, `tag:`) when you also need `subpath:`, `unitPaths:`, or disambiguation between a branch and tag of the same name.

To inspect a Git repository's available SemVer tags, non-SemVer tags, current `HEAD` commit hash, and ready-to-paste `nik.yaml` snippet, run:

```bash
nik pkg info https://github.com/nikrun/cli
```

##### SemVer tag

A SemVer constraint such as `@^0.2.0` selects a tagged release (`v1.2.3` or `1.2.3`). `nik` picks the lowest matching tag and `nik pkg update` moves to the newest compatible one. See [Version Constraints](#version-constraints-minimal-version-selection-mvs) for the supported operators. This is the recommended selector for published packages.

```yaml
dependencies:
  lsp-protocol: https://github.com/nikrun/lsp-protocol@^0.2.0
```

##### Commit hash

A commit hash such as `@4f025e77` pins the package to exactly that commit. Use it for repositories without tags or when you need an exact revision.

```yaml
dependencies:
  pinned-lib: https://codeberg.org/example/fpc-lib@4f025e77
```

##### Branch

Anything after `@` that is neither a commit hash nor a SemVer constraint is resolved against both branches (`refs/heads/*`) and tags (`refs/tags/*`), and recorded unambiguously in `nik.lock` as `branch:` or `tag:`. When a repository has both a branch and a tag with the same name, `nik` refuses to guess and asks for explicit `branch:` or `tag:` in the mapping form:

```yaml
dependencies:
  pascaline: https://github.com/nikrun/pascaline@main

  pascaline-expanded:
    url: https://github.com/nikrun/pascaline
    branch: main
```

A branch moves, so reproducibility comes from `nik.lock`, which records the branch together with the commit it resolved to:

- `nik build` and `nik pkg fetch` keep using the locked commit.
- Only `nik pkg update` advances the package to the current branch head.
- Changing the branch in `nik.yaml` re-resolves it; `--locked` fails if the entry is missing or out of sync.
- A package cannot be required with a branch and a commit or SemVer constraint at the same time, nor with two different branches.
- Branch names may only contain `A-Z a-z 0-9 . _ / -`, must not start with `-`, and must not contain `..`.

Branches are convenient for packages you develop together; prefer SemVer tags or commit hashes for published packages.

##### Tag

For repositories that publish non-SemVer release tags (such as `2.4-stable` or `2.3.stable`), or when you want to pin a specific tag without SemVer/MVS range comparison, pass `@<tag>` in the URL or `tag:` in the mapping form:

```yaml
dependencies:
  my-lib: https://github.com/example/my-lib@2.4-stable

  mormot2:
    url: https://github.com/synopse/mORMot2
    tag: 2.4-stable
    unitPaths: [src/core, src/net]
    includePaths: [src]
    includePathsFromUnitPaths: true   # default: unitPaths are also added to -Fi (before includePaths, deduplicated)
```

- `nik` resolves `refs/tags/<name>` directly (peeling annotated tags to their underlying commit) and pins `tag:`, `rev:`, and `integrity:` in `nik.lock`.
- `nik build` and `nik pkg fetch` keep using the locked commit; `nik pkg update` re-checks the remote tag and updates `rev:` if the tag moved upstream.
- Changing `@<tag>` or `tag:` in `nik.yaml` re-resolves it; `--locked` fails if the lock entry is missing or out of sync.
- `tag:` is mutually exclusive with `version`, `rev`, and `branch`, and cannot be combined with a different `tag:` for the same package.
- Tag names follow the same safe character rules as `branch` (`A-Z a-z 0-9 . _ / -`, no leading `-`, no `..`).

#### Remote archive

A `.zip`, `.tar.gz` or `.tgz` file served over `https://`, `http://`, `ssh://` or `file:///`. It is downloaded to the package cache and its SHA-256 checksum is recorded in `nik.lock`. Use it for packages distributed as release downloads rather than Git repositories.

```yaml
dependencies:
  vendor-sdk: https://packages.example.com/pascal/vendor-sdk-2.1.0.zip
```

### Source Search Paths (`unitPaths` & `includePaths`)

When consuming a repository or archive that does not ship a `nik.yaml` (or when overriding a package's source directories), set `unitPaths` and/or `includePaths` on the dependency mapping (relative to the package root; any `libraryPaths`, `objectPaths`, `resourcePaths`, and `linkLibraries` from the package's own `nik.yaml` are preserved):

- By default (`includePathsFromUnitPaths: true`), every `unitPaths` entry of the dependency mapping is also passed as `-Fi` before explicit `includePaths` (duplicates removed)—matching [`build.includePathsFromUnitPaths`](/docs/reference/manifest#build-compiler-flags). A dependency without `nik.yaml` or explicit paths adds its root directory to both `-Fu` and `-Fi`.
- Set `includePathsFromUnitPaths: false` on the dependency mapping to keep `-Fu` and `-Fi` strictly separate for that dependency (including in the root-directory fallback without a manifest).

### Transitive Local Overrides

When developing a package locally alongside an application or another library that depends on it (directly or transitively), combine `url` and `path` in the root project's `nik.yaml`:

```yaml
dependencies:
  lsp-protocol:
    url: https://github.com/nikrun/lsp-protocol
    path: ../lsp-protocol
```

`nik` substitutes `../lsp-protocol` for `https://github.com/nikrun/lsp-protocol` across the **entire direct and transitive dependency graph** without editing intermediate packages.

## Version Constraints & Minimal Version Selection (MVS)

Supported SemVer 2.0 constraints for Git tags (`v1.2.3` or `1.2.3`):

- **Caret (`^1.2.0`):** Compatible updates (`>=1.2.0 <2.0.0`; for `^0.2.1`, `>=0.2.1 <0.3.0`).
- **Tilde (`~1.2.0`):** Patch-level updates (`>=1.2.0 <1.3.0`).
- **Exact (`1.2.3` or `=1.2.3`):** Exact version match.
- **Comparators (`>=1.0.0`, `<2.0.0`):** Explicit version bounds.

Because Free Pascal shares a flat global unit namespace per compilation, `nik` resolves transitive dependencies via **Minimal Version Selection (MVS)**:

1. **Locked reuse:** If `nik.lock` already contains a version satisfying all constraints in the graph, `nik` reuses it without querying remote servers.
2. **Fresh resolution:** For unlocked dependencies, `nik` picks the **lowest SemVer tag** that satisfies every constraint across the dependency graph.
3. **Explicit upgrade:** Running `nik pkg update` queries remote tags and upgrades `nik.lock` to the **newest compatible SemVer tag** within `nik.yaml` bounds (and moves `branch:` dependencies to the current branch head, or re-checks `tag:` dependencies in case a tag moved).

## Commands

`nik build` fetches missing packages automatically, so you rarely need to run package commands manually except to pre-warm caches, inspect dependencies, or upgrade `nik.lock`:

```bash
nik pkg fetch                    # Download & verify all dependencies and sync nik.lock
nik pkg fetch --locked           # CI check: verify nik.lock and populate cache without changes
nik pkg update                   # Upgrade all SemVer packages in nik.lock to newest compatible tags
nik pkg update lsp-protocol      # Upgrade a single package in nik.lock
nik pkg list                     # List resolved direct & transitive dependencies
nik pkg info <git-url>           # Show remote SemVer & non-SemVer tags and HEAD commit
```

Both `nik pkg fetch` and `nik pkg update` accept `--json` for a structured summary and `--json-stream` for live NDJSON progress events (see [CLI Reference](/docs/reference/cli#ndjson-progress-stream-json-stream)). `nik pkg list` reports whether each dependency belongs to `build` or `test` scope (when `--test` is passed) and reports uncached packages cleanly under `--offline` (`"scope"` and `"cached"` in `--json`).

## Cache & `nik.lock`

Downloaded packages are extracted once into the immutable user-scope **Package Cache** (`~/.nikrun/cache/pkg/`). `nik` fetches Git tags via Git Smart HTTP and downloads release archives over HTTPS directly on GitHub, GitLab, and Codeberg/Gitea—falling back to the `git` CLI only for SSH or custom Git servers.

Commit `nik.lock` to version control alongside `nik.yaml`:

```yaml
# Auto-generated by nik. Commit this file to version control.
lockVersion: 1

packages:
  - id: https://github.com/nikrun/lsp-protocol
    kind: git
    url: https://github.com/nikrun/lsp-protocol
    version: 0.2.0
    rev: 8f3a19c4d2e0b71a9c54f8e1203948576abcdef0
    integrity: sha256-9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
```

For `kind: git`, `integrity` hashes the sorted relative file paths and contents (`sha256-<hex>`), ensuring identical cryptographic verification across Windows, Linux, and macOS regardless of whether the package was fetched as an HTTP `.zip` archive or via `git` CLI. Whenever dependencies are removed from `nik.yaml`, `nik` automatically prunes unused entries from `nik.lock`.

## Authoring & Publishing

Publishing a Nikrun package requires no central registry account—any Git repository (or subdirectory inside a monorepo) containing a `package:` manifest can be consumed immediately.

1. Scaffold a reusable source unit package:
   ```bash
   nik init my-utils --pkg
   ```
2. Declare exported `unitPaths` (and optional `includePaths` or `dependencies`) in `nik.yaml`. Unlike `program` and `library` projects, **`toolchain.fpc` is optional on `package` manifests** because consuming applications compile package units using their own pinned Free Pascal Compiler (when you open a package standalone in an editor, `nik lsp` uses `toolchain.fpc` if present or falls back to an installed host Compiler):
   ```yaml
   schemaVersion: 1

   package:
     name: my-utils
     version: 0.1.0
     license: MIT

     build:
       mode: objfpc
       longStrings: true
       unitPaths: [src]
   ```
3. Commit your sources and push a SemVer Git tag (`v0.1.0` or `0.1.0`) to GitHub, GitLab, Codeberg, or any Git server:
   ```bash
   git tag v0.1.0
   git push origin main --tags
   ```

Consumers can now depend on `<repo-url>@^0.1.0` (or set `subpath: packages/my-utils` for multi-package repositories).
