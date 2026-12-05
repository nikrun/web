# CI/CD & AI Agents

`nik` is designed for both interactive terminals and automated environments such as CI pipelines and AI coding agents.

<NikDocMedia id="ci" />

## Headless Behavior

When `stdout` is redirected, `CI` is set, or `NO_COLOR` is non-empty, `nik` automatically:

- Disables cursor-rewriting progress spinners and ANSI color escapes.
- Never blocks on interactive prompts.
- Isolates compiled units in `.nik/cache/<sdkId>-<profile>` so parallel Git worktrees or concurrent agent runs never collide.

## JSON Output (`--json`)

Every inspection and build command supports `--json`, emitting deterministic JSON to `stdout`:

- `nik build --json`
- `nik test --json`, `nik test --list --json` (plus streaming `nik test --json-stream`)
- `nik init --json`
- `nik sdk list --json`, `nik sdk info <ver> --json`, `nik sdk update --json`
- `nik pkg fetch --json`, `nik pkg update --json`, `nik pkg list --json`, `nik pkg info <url> --json`

In interactive terminals, `--json` formats output with 2-space indentation for readability. When `stdout` is redirected (pipes, CI runners, or AI agent subprocesses), `nik` automatically emits **compact single-line JSON** for line-oriented parsing and minimal token overhead.

### `nik build` Schema

`nik build --json` parses raw Free Pascal (`ppc* -vq`) output into structured compiler diagnostics with exact file paths, line numbers, columns, numeric FPC message codes, and severities (`fatal`, `error`, `warning`, `note`, `hint`):

```json
{
  "success": false,
  "exitCode": 1,
  "durationMs": 42,
  "project": {
    "kind": "program",
    "name": "my-app",
    "version": "0.1.0",
    "profile": "debug",
    "manifestPath": "/work/my-app/nik.yaml",
    "projectDir": "/work/my-app",
    "entryPath": "/work/my-app/src/main.pas"
  },
  "toolchain": {
    "sdkId": "nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux",
    "fpcVersion": "3.2.4",
    "targetTriplet": "x86_64-linux",
    "installPath": "/home/runner/.nikrun/sdks/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux",
    "sdkInstalled": false,
    "compilerBinary": "/home/runner/.nikrun/sdks/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux/bin/x86_64-linux/ppcx64",
    "fpcCfg": "/home/runner/.nikrun/sdks/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux/bin/x86_64-linux/fpc.cfg"
  },
  "output": {
    "binaryPath": "/work/my-app/.nik/bin/my-app",
    "cacheDir": "/work/my-app/.nik/cache/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux-debug",
    "sizeBytes": 0,
    "linesCompiled": 18
  },
  "counts": {
    "errors": 1,
    "warnings": 0,
    "notes": 0,
    "hints": 0
  },
  "diagnostics": [
    {
      "file": "/work/my-app/src/main.pas",
      "line": 12,
      "column": 3,
      "severity": "error",
      "code": 5000,
      "message": "Identifier not found \"UnknownProc\""
    }
  ]
}
```

## Testing (`nik test`)

`nik test` auto-discovers fpcunit test units, builds a runner with the project's pinned SDK, and runs it. Exit code `0` means all tests passed; `1` means a test failed or leaked memory; a compiler exit code signals a build failure; `2` is a usage error. Use `--locked` in CI.

```bash
nik test --locked --json                       # One structured report on stdout
nik test --list --json                         # Discover tests without compiling (no SDK needed)
nik test --json-stream                         # NDJSON events while tests run
nik test --json nik.pkg.semver.test            # Run a single unit, class, or test id
```

- **`--json`** returns `success`, `exitCode`, `build.diagnostics` (compiler errors on build failure), `summary` (`total`, `passed`, `failed`, `errors`, `ignored`), `leaks.unfreedBlocks`, and per-test `status` with `failure.message`, `failure.file`, and `failure.line`, so agents can jump straight to the failing assertion.
- **`--json-stream`** emits one JSON object per line (`build`, `start`, `output`, `pass`, `fail`, `ignore`, `summary`), ideal for progress display and early abort.
- Preflight errors (for example, a missing manifest) are emitted as JSON on `stdout` with an empty `stderr`.

See the [CLI reference](/docs/reference/cli#test) for complete schemas and [Testing](/docs/testing) for writing tests.

## GitHub Actions
Use the official [`nikrun/github-setup`](https://github.com/nikrun/github-setup) action to install `nik` into `~/.nikrun/bin` and add it to `GITHUB_PATH`, then run `nik build --locked` to automatically provision the Free Pascal SDK pinned in `nik.yaml`, verify `nik.lock` integrity, and compile across Linux, macOS, and Windows (`x86_64` & `aarch64`).

See [`nikrun/examples`](https://github.com/nikrun/examples) for complete example projects built, tested and run on a 6-target matrix.

```yaml
name: Build Matrix

on: [push, pull_request]

jobs:
  build:
    strategy:
      fail-fast: false
      matrix:
        runner:
          - ubuntu-24.04
          - ubuntu-24.04-arm
          - macos-15-intel
          - macos-latest
          - windows-latest
          - windows-11-arm
    runs-on: ${{ matrix.runner }}

    steps:
      - uses: actions/checkout@v7

      - uses: nikrun/github-setup@v1

      - name: Build Release
        run: nik build -p release --locked

      - name: Test
        run: nik test --locked
```

To stamp a release with its CI tag, pass it with `--build-version`. The tag becomes `ProjectVersion` in the generated unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) and the file version of the Windows `.exe` (see [`windows`](/docs/reference/manifest#windows)), and `nik.yaml` stays untouched:

```yaml
      - name: Build Release
        run: nik build -p release --locked --build-version "v1.4.2-build.${{ github.run_number }}-channel.stable"
```

### Caching SDKs & Packages

To persist `~/.nikrun/sdks` and `~/.nikrun/cache/pkg` across workflow runs, combine `nikrun/github-setup` with `actions/cache`:

```yaml
      - uses: actions/checkout@v7

      - uses: nikrun/github-setup@v1

      - name: Cache Nikrun SDKs & Packages
        uses: actions/cache@v4
        with:
          path: |
            ~/.nikrun/sdks
            ~/.nikrun/cache/pkg
          key: nikrun-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('nik.yaml', 'nik.lock') }}
          restore-keys: |
            nikrun-${{ runner.os }}-${{ runner.arch }}-

      - name: Build Release
        run: nik build -p release --locked
```

### Action Inputs & Outputs

| Kind | Name | Description |
| :--- | :--- | :--- |
| **Input** | `channel` | Release channel to install (`stable` default or `insider`). |
| **Input** | `version` | Specific `nik` CLI version or Git tag (e.g. `0.2.0` or `v0.2.0`). |
| **Input** | `nikrun-home` | Custom `NIKRUN_HOME` root directory (exported to `GITHUB_ENV` when set). |
| **Input** | `github-token` | GitHub token for release API lookups (defaults to <code v-pre>${{ github.token }}</code>). |
| **Output** | `version` | Resolved `nik` CLI version tag reported by `nik --version`. |
| **Output** | `nik-path` | Absolute path to the installed `nik` (`nik.exe` on Windows) binary. |
| **Output** | `nikrun-home` | Resolved `NIKRUN_HOME` root directory. |

## GitLab CI

```yaml
build-linux:
  image: debian:bookworm-slim
  variables:
    NIKRUN_HOME: "$CI_PROJECT_DIR/.nikrun-home"
  cache:
    key: "nikrun-$CI_RUNNER_EXECUTABLE_ARCH"
    paths:
      - .nikrun-home/sdks/
      - .nikrun-home/cache/pkg/
  before_script:
    - apt-get update && apt-get install -y --no-install-recommends curl ca-certificates binutils
    - curl -fsSL https://nikrun.dev/install.sh | bash -s -- --bin-only
    - export PATH="$NIKRUN_HOME/bin:$PATH"
  script:
    - nik build -p release --locked
```
