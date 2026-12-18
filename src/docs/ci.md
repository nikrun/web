# CI/CD

`nik` is built for automated pipelines: headless output detection, deterministic `--locked` builds, isolated caches, and a single native binary across Linux, macOS, and Windows (`x86_64` & `aarch64`).

<NikDocMedia id="ci" />

## Headless & Locked Behavior

When `stdout` is redirected, `CI` is set, or `NO_COLOR` is non-empty, `nik` automatically:

- Disables cursor-rewriting progress spinners and ANSI color escapes.
- Never blocks on interactive prompts.
- Isolates compiled units in `.nik/cache/<sdkId>/<profile>/<slot>` so parallel runners or concurrent jobs never collide.

Pass `--locked` (`nik build --locked`, `nik test --locked`) in CI so builds fail fast if `nik.lock` is missing or out of sync with `nik.yaml`.

For machine-readable `--json` / `--json-stream` schemas and LLM-ready documentation, see [AI Agents](/docs/ai-agents).

## Testing in CI

`nik test` auto-discovers fpcunit test units, builds a runner with the project's pinned Free Pascal Compiler, and runs it. Exit code `0` means all tests passed; `1` means a test failed or leaked memory; a compiler exit code signals a build failure; `2` is a usage error.

```bash
nik test --locked
nik test --locked --json
nik test --locked --coverage-lcov coverage/lcov.info
```

Pass `--coverage` or `--coverage-lcov <path>` to collect statement, branch, and declaration code coverage and export an LCOV tracefile for CI coverage services without modifying project sources.

See [Testing](/docs/testing) for writing tests and [AI Agents](/docs/ai-agents#testing-json-output) for `--json` and `--json-stream` output details.

## GitHub Actions

Use the official [`nikrun/github-setup`](https://github.com/nikrun/github-setup) action to install `nik` into `~/.nikrun/bin` and add it to `GITHUB_PATH`, then run `nik build --locked` to automatically provision the Free Pascal Compiler pinned in `nik.yaml`, verify `nik.lock` integrity, and compile across Linux, macOS, and Windows (`x86_64` & `aarch64`).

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

### Cross-Compiling from a Single Runner

If you want one CI runner to produce release binaries for multiple platforms without booting extra OS runners, pass `--target <cpu>-<os>` to `nik build` (see [Cross-Compiling](/docs/cross-compiling)):

```yaml
      - name: Cross-Compile Release Binaries
        run: |
          nik build -p release --locked --target x86_64-win64
          nik build -p release --locked --target x86_64-linux
          nik build -p release --locked --target aarch64-linux
```

`nik` automatically installs the required Target Units (`~/.nikrun/sdk/targetunits`), Cross-Tools (`~/.nikrun/sdk/crosstools`), and Linux Sysroots (`~/.nikrun/sdk/sysroots`) and outputs each artifact into `.nik/bin/<targetTriplet>/`.

### Caching the SDK & Packages

To persist downloaded SDK components and packages across workflow runs, combine `nikrun/github-setup` with `actions/cache`:

```yaml
      - uses: actions/checkout@v7

      - uses: nikrun/github-setup@v1

      - name: Cache Nikrun SDK & Packages
        uses: actions/cache@v4
        with:
          path: |
            ~/.nikrun/sdk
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
| **Output** | `version` | Resolved `nik` CLI version tag reported by `nik self version`. |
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
      - .nikrun-home/sdk/
      - .nikrun-home/cache/pkg/
  before_script:
    - apt-get update && apt-get install -y --no-install-recommends curl ca-certificates binutils
    - curl -fsSL https://nikrun.dev/install.sh | bash -s -- --bin-only
    - export PATH="$NIKRUN_HOME/bin:$PATH"
  script:
    - nik build -p release --locked
```
