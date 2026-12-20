# Packages

After this guide you can add libraries to your project from a local folder, a Git repository, or an archive, keep their versions reproducible, and publish your own package. Nikrun needs no central registry: dependencies come straight from their source.

<NikDocMedia id="packages" />

## Adding a Dependency

Add dependencies under `dependencies:` in `nik.yaml`. The key is the name, the value says where the package comes from:

```yaml
dependencies:
  # Local folder (unpublished library or workspace sibling)
  my-utils: ../my-utils

  # Git repository, followed by @ and a version, commit, branch, or tag
  lsp-protocol: https://github.com/nikrun/lsp-protocol@^0.2.0
  pinned-lib: https://codeberg.org/example/fpc-lib@4f025e77
  tracked-lib: https://github.com/nikrun/pascaline@main
  tagged-lib: https://github.com/example/mylib@2.4-stable

  # Archive (.zip, .tar.gz, .tgz), remote URL or local file
  vendor-sdk: https://packages.example.com/pascal/vendor-sdk-2.1.0.zip
  local-bundle: ./vendor/bundle-1.0.0.zip

  # Expanded form: monorepo subpath, repository without nik.yaml, or local override
  legacy-lib:
    url: https://github.com/example/legacy-pascal
    version: ~1.4.0
    unitPaths: [Source, Source/Common]

  monorepo-pkg:
    url: https://github.com/nikrun/cli
    version: ^0.1.0
    subpath: lsp-protocol

  dev-override:
    url: https://github.com/nikrun/lsp-protocol
    path: ../lsp-protocol
```

You can also declare `dependencies:` inside target or profile sections. `nik build` fetches missing packages automatically.

## Where a Package Comes From

`nik` decides the kind from how the value starts and ends:

| Kind | Starts with | Ends with | Behavior |
| :--- | :--- | :--- | :--- |
| Local path | `./`, `../`, `/`, `\` or a drive letter | a folder | Compiled directly from disk. Not written to `nik.lock`. |
| Local archive | same as above | `.zip`, `.tar.gz`, `.tgz` | Extracted to the package cache. Its SHA-256 checksum is recorded in `nik.lock`. |
| Git repository | `https://`, `http://`, `ssh://`, `file:///` | `@` and a selector | Pinned to a commit in `nik.lock`. |
| Remote archive | `https://`, `http://`, `ssh://`, `file:///` | `.zip`, `.tar.gz`, `.tgz` | Downloaded to the package cache. Its SHA-256 checksum is recorded in `nik.lock`. |

### Local Path

A folder on disk, such as an unpublished library or a sibling project. It is compiled from its location, so edits take effect immediately. Nothing is cached.

```yaml
dependencies:
  my-utils: ../my-utils
```

Use it while you develop a package next to the application that uses it. To apply the same idea to a package that other dependencies pull in, see [Transitive Local Overrides](#transitive-local-overrides).

### Local Archive

An archive file on disk, for example a vendored library checked into your repository.

```yaml
dependencies:
  local-bundle: ./vendor/bundle-1.0.0.zip
```

### Git Repository

A repository URL followed by `@` and a selector that says which revision to use. `nik` resolves the selector to a commit and pins it in `nik.lock`. To see the available tags, the current commit, and a ready-to-paste `nik.yaml` snippet for a repository, run:

```bash
nik pkg info https://github.com/nikrun/cli
```

Use the expanded form (`version:`, `rev:`, `branch:`, `tag:`) when you also need `subpath:` or `unitPaths:`, or when a branch and a tag share a name.

#### SemVer Tag

A constraint such as `@^0.2.0` selects a tagged release (`v1.2.3` or `1.2.3`). `nik` picks the lowest matching tag, and `nik pkg update` moves to the newest compatible one. See [Version Constraints](#version-constraints) for the operators. This is the recommended selector for published packages.

```yaml
dependencies:
  lsp-protocol: https://github.com/nikrun/lsp-protocol@^0.2.0
```

#### Commit Hash

A commit hash pins the package to exactly that commit. Use it for repositories without tags or when you need an exact revision.

```yaml
dependencies:
  pinned-lib: https://codeberg.org/example/fpc-lib@4f025e77
```

#### Branch

Anything after `@` that is neither a commit hash nor a SemVer constraint is looked up as a branch and as a tag, and `nik.lock` records which one it was. If a repository has a branch and a tag with the same name, `nik` asks you to choose with `branch:` or `tag:` in the expanded form:

```yaml
dependencies:
  pascaline: https://github.com/nikrun/pascaline@main

  pascaline-expanded:
    url: https://github.com/nikrun/pascaline
    branch: main
```

A branch moves, so reproducibility comes from `nik.lock`, which stores the branch together with the commit it resolved to:

- `nik build` and `nik pkg fetch` keep using the locked commit.
- Only `nik pkg update` advances the package to the current branch head.
- Changing the branch in `nik.yaml` resolves it again. With `--locked`, a missing or outdated entry is an error.
- A package cannot be required with a branch and a commit or SemVer constraint at the same time, nor with two different branches.
- Branch names may only contain `A-Z a-z 0-9 . _ / -`, must not start with `-`, and must not contain `..`.

Branches suit packages you develop together. For published packages, prefer SemVer tags or commit hashes.

#### Tag

For repositories that publish non-SemVer release tags such as `2.4-stable`, or when you want one specific tag without version comparison, use `@<tag>` in the URL or `tag:` in the expanded form:

```yaml
dependencies:
  my-lib: https://github.com/example/my-lib@2.4-stable

  mormot2:
    url: https://github.com/synopse/mORMot2
    tag: 2.4-stable
    unitPaths: [src/core, src/net]
    includePaths: [src]
```

- `nik` pins `tag:`, `rev:`, and `integrity:` in `nik.lock`. Annotated tags resolve to their underlying commit.
- `nik build` and `nik pkg fetch` keep using the locked commit. `nik pkg update` checks the remote tag again and updates `rev:` if the tag moved.
- Changing the tag in `nik.yaml` resolves it again. With `--locked`, a missing or outdated entry is an error.
- `tag:` cannot be combined with `version`, `rev`, or `branch`, nor with a different tag for the same package.
- Tag names follow the same character rules as branch names.

### Remote Archive

An archive served over `https://`, `http://`, `ssh://`, or `file:///`. Use it for packages distributed as release downloads instead of Git repositories.

```yaml
dependencies:
  vendor-sdk: https://packages.example.com/pascal/vendor-sdk-2.1.0.zip
```

### Git Hosts

`nik` knows three Git hosts by their hostname. A self-hosted server counts too when the first part of its hostname is the host's name, for example `gitlab.example.com` or `forgejo.example.org`.

| Host | Hostname | Web URL of a file or folder |
| :--- | :--- | :--- |
| GitHub | `github.com` | `/blob/…`, `/tree/…`, `/raw/…`, and `raw.githubusercontent.com` links |
| GitLab | `gitlab.com`, `gitlab.*` | `/-/blob/…`, `/-/tree/…`, `/-/raw/…` |
| Gitea, Forgejo, Codeberg | `codeberg.org`, `gitea.*`, `forgejo.*` | `/src/branch/…`, `/src/tag/…`, `/src/commit/…`, and the same with `/raw/` |

From these hosts, `nik` downloads the archive of a commit over HTTPS instead of cloning the repository. [`nik run`](/docs/running#running-code-from-a-url) also accepts their web URLs of single files and folders, such as `https://gitlab.com/group/repo/-/blob/main/app.pas`. Each host accepts only its own form: a GitHub-style URL on a GitLab server is not a file URL, nor the other way round.

Every other Git server, including `ssh://` and `file:///` URLs, works with a plain repository URL. `nik` then uses the `git` program.

## Source Search Paths

A repository or archive without its own `nik.yaml` needs to be told where its source files are. Set `unitPaths` and, if needed, `includePaths` in the expanded form, relative to the package root. Both accept [patterns](/docs/reference/manifest#search-path-patterns) such as `Source/**`, and `excludePaths` leaves directories of the pattern results out. Library paths, object paths, resource paths, and linked libraries from the package's own `nik.yaml` are kept.

```yaml
dependencies:
  mormot2:
    url: https://github.com/synopse/mORMot2
    tag: 2.4-stable
    unitPaths: [src/core, src/net]
    includePaths: [src]
    includePathsFromUnitPaths: false   # keep unit paths and include paths separate
```

By default, every unit path is also searched for include files, before the explicit include paths and without duplicates. This matches [`build.includePathsFromUnitPaths`](/docs/reference/manifest#build-compiler-flags). Set `includePathsFromUnitPaths: false` to keep them strictly separate for one dependency. A dependency without a `nik.yaml` and without explicit paths uses its root folder for both.

## Transitive Local Overrides

To develop a package next to an application or library that depends on it, directly or through other packages, combine `url` and `path` in the root project's `nik.yaml`:

```yaml
dependencies:
  lsp-protocol:
    url: https://github.com/nikrun/lsp-protocol
    path: ../lsp-protocol
```

`nik` then uses `../lsp-protocol` instead of the URL across the whole dependency graph, without editing the packages in between.

## Version Constraints

Git tags (`v1.2.3` or `1.2.3`) can be selected with these SemVer 2.0 constraints:

| Constraint | Example | Allows |
| :--- | :--- | :--- |
| Caret | `^1.2.0` | Compatible updates: `>=1.2.0 <2.0.0`. For `^0.2.1`: `>=0.2.1 <0.3.0`. |
| Tilde | `~1.2.0` | Patch updates: `>=1.2.0 <1.3.0`. |
| Exact | `1.2.3` or `=1.2.3` | Exactly this version. |
| Comparators | `>=1.0.0`, `<2.0.0` | Explicit bounds. |

Free Pascal shares one flat unit namespace per compilation, so `nik` resolves dependencies of dependencies with Minimal Version Selection:

1. **Locked reuse.** If `nik.lock` already holds a version that satisfies every constraint, `nik` reuses it without contacting any server.
2. **Fresh resolution.** For packages that are not locked yet, `nik` picks the lowest tag that satisfies every constraint in the graph.
3. **Explicit upgrade.** `nik pkg update` moves `nik.lock` to the newest compatible tag, advances branch dependencies to the current branch head, and checks tag dependencies again in case a tag moved.

## Managing Packages

`nik build` fetches missing packages on its own. Use the package commands to download ahead of time, inspect dependencies, or upgrade:

```bash
nik pkg fetch                    # Download and verify all dependencies, and sync nik.lock
nik pkg fetch --locked           # CI check: verify nik.lock and fill the cache without changes
nik pkg update                   # Upgrade all SemVer packages to the newest compatible tags
nik pkg update lsp-protocol      # Upgrade a single package
nik pkg list                     # List direct and transitive dependencies
nik pkg info <git-url>           # Show remote tags and the current commit
```

For machine-readable output of these commands, see the [CLI Reference](/docs/reference/cli#ndjson-progress-stream-json-stream).

## Lockfile and Package Cache

`nik` writes `nik.lock` next to `nik.yaml` and keeps it up to date. It pins every resolved version, commit, and checksum, so builds are identical on every machine and in CI. Commit it to version control. Entries for dependencies you remove from `nik.yaml` are pruned automatically.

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

For Git packages, `integrity` is a hash over all file paths and contents. The files are those of the archive a Git host serves for the commit: the `.gitattributes` rules `export-ignore` and `export-subst` apply, and text files have LF line endings. The hash is therefore the same on Windows, Linux, and macOS, whether the package was downloaded as an archive or fetched with `git`.

Downloaded packages are unpacked once into a read-only, user-wide package cache in `~/.nikrun/cache/pkg/`. `nik` fetches Git tags over HTTPS and downloads release archives directly from the [known Git hosts](#git-hosts). It falls back to the `git` program only for SSH and other Git servers.

## Publishing Your Own Package

Any Git repository, or a subfolder of one, that contains a `package:` manifest can be used as a dependency. No registry account is needed.

1. Create a package project:

   ```bash
   nik init my-utils --pkg
   ```

2. In `nik.yaml`, list the folders with your units under `unitPaths`. A package does not need `toolchain.fpc`, because projects that use it compile its units with their own compiler. When you open a package on its own in your editor, `nik lsp` uses `toolchain.fpc` if present and otherwise an installed Compiler.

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

3. Commit your sources and push a SemVer tag to any Git server:

   ```bash
   git tag v0.1.0
   git push origin main --tags
   ```

Others can now depend on it with `<repo-url>@^0.1.0`, or with `subpath: packages/my-utils` when the repository holds several packages.

## Next Steps

- [Building](./builds): compile your project and its dependencies.
- [Running](./running): build and start a program in one step.
- [Manifest Reference](./reference/manifest): all `nik.yaml` keys.
