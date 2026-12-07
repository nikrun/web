# CLI

Complete command and flag reference for the `nik` executable.

```text
nik [GLOBAL FLAGS] <COMMAND> [ARGS]
```

## Global Flags

Accepted before or after any `<COMMAND>`:

| Flag | Description |
| :--- | :--- |
| `--nikrun-home <DIR>` | Override the Nikrun root directory (defaults to `~/.nikrun` or `$NIKRUN_HOME`). |
| `--no-color` | Disable ANSI colored output (also enabled automatically when `NO_COLOR` is non-empty or `stdout` is not a TTY). |
| `-V`, `--version` | Print `nik` version, host target triplet, and compiler build info. |
| `-h`, `--help` | Display global or command-specific help. |

## `init`

Scaffold a new Free Pascal project (`nik.yaml`, `.gitignore`, and starter source file).

```text
nik init [<DIR>] [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[<DIR>]` | `.` | Target directory (created if it does not exist). |
| `--program` | *(default)* | Initialize an executable application (`program`). |
| `--lib`, `--library` | — | Initialize a native shared library (`library`). |
| `--pkg`, `--package` | — | Initialize a reusable source unit collection (`package`). |
| `--name <NAME>` | Directory name | Project or package name written to `nik.yaml`. |
| `--fpc <VERSION>` | Highest installed SDK (or `3.2.4`) | Exact Free Pascal version written to `toolchain.fpc`. |
| `--template <FILE>` | `~/.nikrun/template.yaml` (if present) | Blueprint YAML file applied during scaffolding. |
| `-f`, `--force` | `false` | Overwrite an existing `nik.yaml` file. |
| `--json` | `false` | Emit structured JSON initialization summary. |

## `build`

Compile a `program` or `library` project using `nik.yaml`, a single Pascal file, or a web URL.

```text
nik build [FLAGS] [SOURCE]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[SOURCE]` | *(current directory)* | Project directory or `nik.yaml`, a Pascal file (`.pas`, `.pp`, `.lpr`, `.dpr`), or an `https://` Git URL (repository, `…/blob/<ref>/<file>`, `…/tree/<ref>/<dir>`, or `…repo@<ref>`). Files and URLs are written to `./.nik/bin/<name>`. See [Running](/docs/running) for details. |
| `-p`, `--profile <NAME>` | `debug` | Build using the named profile from `nik.yaml`. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory. |
| `--clean` | `false` | Delete the active profile's build cache (`.nik/cache/...`) and pass `-B` to `ppc*`. |
| `--build-version <VERSION>` | *(`version` from `nik.yaml`)* | Use `<VERSION>` instead of `version` for this build, for example a CI tag such as `v0.2.0-build.16-channel.stable`. It feeds the generated unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) and the Windows `VERSIONINFO` (see [`windows`](/docs/reference/manifest#windows)). |
| `--locked` | `false` | Require `nik.lock` to exist and match `nik.yaml` without modifying it. |
| `--offline` | `false` | Use only locally installed SDKs and cached packages in `~/.nikrun` without network access. |
| `-v`, `--verbose` | `false` | Print full `ppc*` command line and include compiler notes and hints. |
| `-q`, `--quiet` | `false` | Omit the `Building …` / `Built …` progress lines from stdout; diagnostics still print (notes and hints to stderr). |
| `--json` | `false` | Emit structured JSON build report and parsed compiler diagnostics. |

## `run`

Build like `nik build`, then start the resulting `program`. Accepts the same sources. See [Running](/docs/running) for the guide and the trust model of URL sources.

```text
nik run [FLAGS] [SOURCE] [-- PROGRAM_ARGS...]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[SOURCE]` | *(current directory)* | Project directory or `nik.yaml`, a Pascal file, or an `https://` Git URL. |
| `-- PROGRAM_ARGS...` | | Everything after `--` is passed unchanged to your program. |
| `-p`, `--profile <NAME>` | `debug` | Build using the named profile from `nik.yaml`. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. Cannot be combined with `[SOURCE]`. |
| `--trust` | `false` | Run an untrusted URL source without asking (required without a terminal or when `CI` is set). The tree hash is stored in `~/.nikrun/trust.json`. |
| `-q`, `--quiet` | `false` | `nik run`: write nothing to stdout, so it carries only your program's output (for MCP servers and other stdio protocols). Diagnostics, errors, downloads and the trust prompt go to stderr. See [Running](/docs/running#programs-that-talk-on-stdout-quiet). |
| `--clean`, `--build-version`, `--locked`, `--offline`, `-v`, `--verbose` | | Same as `nik build`. |

**Exit codes:** the exit code of your program once it has started. Build failures return the compiler's exit code; refusing an untrusted source or a usage error returns `1`.

## `test`

Discover, compile, and run fpcunit test units (`*_test.pas`, `*_test.pp`, `*.test.pas`, `*.test.pp`) by auto-discovery. See [Testing](/docs/testing) for the guide.

```text
nik test [FLAGS] [FILTER...]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[FILTER...]` | *(all tests)* | Test ids to run, matched case-insensitively. `*` is a wildcard; a filter without `*` matches as a prefix at a `.` boundary (unit, class, or full id). Multiple filters are OR-ed. |
| `-p`, `--profile <NAME>` | `debug` | Build tests using the named profile from `nik.yaml`. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory. |
| `--list` | `false` | List discovered tests via static scan without compiling (needs no SDK or compiler). |
| `--no-run` | `false` | Compile the test runner only. |
| `--clean` | `false` | Delete the test build cache and force a full rebuild. |
| `--build-version <VERSION>` | *(`version` from `nik.yaml`)* | Use `<VERSION>` instead of `version`; it feeds the generated unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) that your units under test may use. |
| `--locked` | `false` | Require `nik.lock` to exist and match `nik.yaml` without modifying it. |
| `--offline` | `false` | Use only locally installed SDKs and cached packages. |
| `-v`, `--verbose` | `false` | Print the compiler invocation and full test output. |
| `--json` | `false` | Emit one structured JSON report on `stdout`. |
| `--json-stream` | `false` | Emit NDJSON events on `stdout` while tests run (IDE integration). |

**Exit codes:** `0` all tests passed · `1` test failure or memory leak (`heaptrc`) · the compiler's exit code on build failure · `2` usage error. With `--json` / `--json-stream`, preflight errors are emitted as JSON on `stdout` with an empty `stderr`.

### `nik test --list --json`

```json
{"success":true,"mode":"list",
 "project":{"kind":"program","name":"nik","manifestPath":"/work/nik/nik.yaml","projectDir":"/work/nik"},
 "warnings":[],
 "tests":[{"id":"nik.pkg.semver.test.TSemVerTests.TestParsesLeadingV",
           "unit":"nik.pkg.semver.test","class":"TSemVerTests","method":"TestParsesLeadingV",
           "file":"/work/nik/src/nik.pkg.semver.test.pas","line":38}]}
```

`file` and `line` point at the method implementation (fallback: declaration). `warnings[]` reports, for example, test units that never call `RegisterTest`.

### `nik test --json`

```json
{"success":false,"exitCode":1,"mode":"run","durationMs":412,
 "project":{"kind":"program","name":"nik","profile":"debug","manifestPath":"/work/nik/nik.yaml","projectDir":"/work/nik"},
 "toolchain":{"sdkId":"nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux","fpcVersion":"3.2.4","targetTriplet":"x86_64-linux","sdkInstalled":true},
 "build":{"success":true,"durationMs":300,"diagnostics":[]},
 "summary":{"total":24,"passed":23,"failed":1,"errors":0,"ignored":0},
 "leaks":{"unfreedBlocks":0},
 "warnings":[],
 "tests":[{"id":"nik.pkg.semver.test.TSemVerTests.TestParsesLeadingV",
           "unit":"nik.pkg.semver.test","class":"TSemVerTests","method":"TestParsesLeadingV",
           "file":"/work/nik/src/nik.pkg.semver.test.pas","line":38,
           "status":"failed","durationMs":2,
           "failure":{"kind":"failure","message":"expected: <1.2.3> but was: <1.2>","file":"/work/nik/src/nik.pkg.semver.test.pas","line":42,"exception":"EAssertionFailedError"},
           "output":""}]}
```

`status` is `passed`, `failed`, `error`, or `ignored`; `failure` is present only for `failed` / `error`. On a build failure, `success` and `build.success` are `false`, `build.diagnostics` carries the compiler diagnostics, and `tests` is empty.

### `nik test --json-stream`

One JSON object per line, in this order:

```text
{"event":"build","success":true,"durationMs":300,"diagnostics":[]}
{"event":"start","id":"U.C.M"}
{"event":"output","id":"U.C.M","text":"..."}
{"event":"pass","id":"U.C.M","durationMs":1}
{"event":"fail","id":"U.C.M","kind":"failure","message":"...","file":"...","line":42,"exception":"EAssertionFailedError","durationMs":2}
{"event":"ignore","id":"U.C.M","message":"..."}
{"event":"summary","success":true,"exitCode":0,"durationMs":412,"summary":{"total":1,"passed":1,"failed":0,"errors":0,"ignored":0},"leaks":{"unfreedBlocks":0}}
```

On a build failure, the stream consists of `build` (`success: false`) followed by `summary` (`success: false`).

## `clean`

Remove checkout-local build and language-server caches under `.nik/cache`. By default, removes all unlocked cache slots (like `cargo clean`); pass `--stale` to remove only orphaned SDK caches and unused slots older than `--max-age`.

```text
nik clean [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory; without it, `nik` searches the current directory and its parents. |
| `--stale` | `false` | Remove only orphaned SDK caches (SDK no longer installed in `~/.nikrun/sdks`) and unused slots older than `--max-age`. |
| `--max-age <DAYS>` | `14` *(or `$NIKRUN_CACHE_MAX_AGE_DAYS`)* | Unused age threshold in days for `--stale` (requires `--stale`; `0` disables age-based pruning while still removing orphaned SDK caches). |
| `--dry-run` | `false` | Show what would be removed and how much space would be freed without deleting anything. |
| `--json` | `false` | Output machine-readable JSON. |

Active builds, tests, and running `nik lsp` sessions hold per-slot locks and are safely skipped (reported under `skipped`).

### `nik clean --json`

```json
{"success":true,"projectDir":"/work/my-app","cacheDir":"/work/my-app/.nik/cache",
 "mode":"stale","dryRun":false,"maxAgeDays":14,"freedBytes":98432100,
 "removed":[{"path":"/work/my-app/.nik/cache/nikrun-fpc-sdk-3.3.1-old/debug/cli-build",
             "relativePath":"nikrun-fpc-sdk-3.3.1-old/debug/cli-build",
             "sdkId":"nikrun-fpc-sdk-3.3.1-old","profile":"debug","slot":"cli-build",
             "reason":"orphaned-sdk","sizeBytes":98432100}],
 "skipped":[]}
```

**Exit codes:** `0` success · `1` error (such as missing `nik.yaml`) · `2` usage error (such as `--max-age` without `--stale` or a negative value).

## `inspect`

Read-only inspection of `nik.yaml` and project configuration without compiling or downloading SDKs.

### `manifest`

Show the resolved settings of `nik.yaml` for a profile: kind, name, the available profiles, and the Free Pascal version, target, entry and SDK the build would use. `nik.yaml` is read and resolved exactly like in `nik build`, but nothing is compiled and no SDK is downloaded or installed, so editors and scripts can call it at any time instead of parsing `nik.yaml` themselves.

```text
nik inspect manifest [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` with the named profile. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` (`nik.yml`) or project directory; without it, `nik` searches the current directory and its parents. |
| `--json` | `false` | Output machine-readable JSON. |

#### `nik inspect manifest --json`

```json
{"success":true,
 "manifestPath":"/work/app/nik.yaml","projectDir":"/work/app",
 "kind":"program","name":"app",
 "profiles":["debug","release","ci"],
 "activeProfile":"debug",
 "resolved":{"fpcVersion":"3.2.4","targetTriplet":"x86_64-linux","hostTriplet":"x86_64-linux",
             "entryPath":"/work/app/src/app.pas","sdkInstalled":true,
             "sdkId":"nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux"}}
```

- `profiles` lists `debug` and `release` first, then the other profiles of `nik.yaml` in file order.
- `targetTriplet` is the target of the installed SDK the build would use, otherwise `toolchain.target` or the host; `hostTriplet` is the target `nik` installs SDKs for on this machine.
- `fpcVersion`, `entryPath` and `sdkId` are `null` when `nik.yaml` sets no `toolchain.fpc`, when there is no entry (for example a `package`), or when the SDK is not installed (`sdkInstalled: false`).

A missing `nik.yaml`, invalid YAML or an unknown profile ends with exit code `1` and, with `--json`, `{"success":false,"exitCode":1,"error":"..."}` on `stdout`.

## `pkg`
Fetch, update, list, and inspect project dependencies declared in `nik.yaml`.

### `fetch`

Download and verify all dependencies declared across `nik.yaml` (`dependencies`, `test.dependencies`, `targets`, `profiles`) and sync `nik.lock`.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. |
| `--locked` | `false` | Require `nik.lock` to be in sync without modifying it. |
| `--offline` | `false` | Verify strictly against `~/.nikrun/cache/pkg` without network access. |
| `--json` | `false` | Output machine-readable JSON. |

### `update`

Upgrade locked SemVer versions in `nik.lock` to the newest compatible Git tags within `nik.yaml` constraints, and move branch dependencies (`@<branch>`) to the current branch head.

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[<NAME>]` | *(all packages)* | Specific dependency alias from `nik.yaml` to upgrade. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. |
| `--json` | `false` | Output machine-readable JSON. |

### `list`

List resolved direct and transitive dependencies, resolved versions/commits, and cache paths.

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-p`, `--profile <NAME>` | `debug` | Resolve dependency graph for the named profile. |
| `--test` | `false` | Include `test.dependencies` in resolution. |
| `--offline` | `false` | Resolve strictly from `~/.nikrun/cache/pkg` without network access. |
| `-m`, `--manifest <PATH>` | `./nik.yaml` | Path to `nik.yaml` or project directory. |
| `--json` | `false` | Output machine-readable JSON. |

### `info`

Query a remote Git repository URL for SemVer tags, `HEAD` commit hash, and a ready-to-paste `nik.yaml` dependency entry.

```text
nik pkg info <URL> [--json]
```

## `sdk`

Discover, install, update, inspect, and remove portable Free Pascal SDKs under `~/.nikrun/sdks/`.

### `list`

Lists locally installed SDKs with commit hashes, per-SDK disk usage, and total storage (`sizeBytes` and `totalSizeBytes` in `--json`), or queries available remote builds (`--remote`, indicating installed and commit-update states).

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-r`, `--remote` | `false` | Query remote `index.json` instead of locally installed SDKs. |
| `--version <VER>` | *(all)* | Filter by FPC version (e.g. `3.2.4`, `3.3.1`). |
| `--os <OS>` | *(all)* | Filter by target OS (`win64`, `linux`, `darwin`). |
| `--arch <CPU>` | *(all)* | Filter by target CPU (`x86_64`, `aarch64`). |
| `--index-url <URL>` | Official `nikrun/sdk` index | Override remote `index.json` URL or local file path. |
| `--json` | `false` | Output machine-readable JSON. |

### `install`

```text
nik sdk install <VERSION|PATH> [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `<VERSION\|PATH>` | *(required)* | Exact FPC version (e.g. `3.2.4`, `3.3.1`) or path to a local SDK `.zip` / directory. |
| `-f`, `--force` | `false` | Reinstall even if the matching SDK is already installed. |
| `--skip-verify` | `false` | Skip SHA-256 checksum verification. |
| `--os <OS>` | Host OS | Override target OS (`win64`, `linux`, `darwin`). |
| `--arch <CPU>` | Host CPU | Override target CPU (`x86_64`, `aarch64`). |
| `--index-url <URL>` | Official `nikrun/sdk` index | Override remote `index.json` URL or local file path. |

### `update`

Compares the upstream `gitCommit` of installed SDKs against remote `index.json` builds, installs newer commits, and removes superseded commit directories.

```text
nik sdk update [<VERSION>] [FLAGS]
```

| Argument / Flag | Default | Description |
| :--- | :--- | :--- |
| `[<VERSION>]` | *(all installed)* | Specific installed FPC version to update. |
| `--skip-verify` | `false` | Skip SHA-256 checksum verification. |
| `--os <OS>` | *(all)* | Filter target OS (`win64`, `linux`, `darwin`). |
| `--arch <CPU>` | *(all)* | Filter target CPU (`x86_64`, `aarch64`). |
| `--index-url <URL>` | Official `nikrun/sdk` index | Override remote `index.json` URL or local file path. |
| `--json` | `false` | Output machine-readable JSON. |

### `info` & `uninstall`

`info` inspects verified toolchain paths, health status, and disk usage (`sizeBytes` in `--json`); `uninstall` removes an installed SDK from `~/.nikrun/sdks/`.

```text
nik sdk info <VERSION> [--os <OS>] [--arch <CPU>] [--json]
nik sdk uninstall <VERSION> [--os <OS>] [--arch <CPU>]
```

## `lsp`

Start the built-in Free Pascal Language Server (LSP 3.17).

```text
nik lsp [FLAGS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--stdio` | `true` | Communicate over standard input/output (`Content-Length` framed JSON-RPC 2.0). |
| `--socket <PORT>` | — | Listen for a single LSP client connection on `127.0.0.1:<PORT>`. |
| `-p`, `--profile <NAME>` | `debug` | Resolve `nik.yaml` using the named profile. |
| `-m`, `--manifest <PATH>` | *(workspace folder)* | Explicit path to `nik.yaml` or project directory. Without it, `nik lsp` uses the `nik.yaml` in the workspace folder the editor opened; see [Other Editors](/docs/vscode-and-lsp#other-editors). |
| `--log-file <PATH>` | — | Append JSON-RPC and server diagnostic logs to `<PATH>`. |
| `--no-project-check` | `false` | Do not check the whole project (entry, or the test runner of a package) after a file is saved; see [Project Check on Save](/docs/vscode-and-lsp#project-check-on-save). |

## Exit Codes

| Exit Code | Meaning |
| :---: | :--- |
| `0` | Command succeeded. |
| `1` | Command, validation, or compilation failed (for `nik test`: a test failed or leaked memory). |
| `> 1` | Underlying compiler process exit status or signal termination (`128 + signal`). |
