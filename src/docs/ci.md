# CI/CD

This page shows how to build and test a Nikrun project in CI. `nik` is one native binary for Linux, macOS, and Windows (`x86_64` and `aarch64`). It detects headless runs automatically and can fail a build when `nik.lock` is out of date.

<NikDocMedia id="ci" />

## Headless and Locked Builds

When `stdout` is redirected, `CI` is set, or `NO_COLOR` is non-empty, `nik` automatically:

- Turns off progress spinners and ANSI colors.
- Never waits for interactive prompts.
- Writes compiled units to `.nik/cache/<sdkId>/<profile>/<slot>`, so parallel runners and concurrent jobs never collide.

Pass `--locked` to `nik build` and `nik test` in CI. The command then fails immediately if `nik.lock` is missing or out of sync with `nik.yaml`.

For the machine-readable `--json` and `--json-stream` output, see [AI Agents](/docs/ai-agents).

## Testing in CI

Run the tests with `nik test --locked`. The exit code is `0` when all tests pass and non-zero otherwise, so the CI job fails on its own.

```bash
nik test --locked
nik test --locked --coverage-lcov coverage/lcov.info
```

The second command also writes an LCOV file for coverage services. See [Testing](/docs/testing) for writing tests, coverage, exit codes, and JSON output.

## GitHub Actions

The official [nikrun/github-setup](https://github.com/nikrun/github-setup) action installs `nik` into `~/.nikrun/bin` and adds it to `GITHUB_PATH`. The first `nik build --locked` then installs the Compiler pinned in `nik.yaml` and verifies `nik.lock`. The same workflow runs on Linux, macOS, and Windows.

The [nikrun/examples](https://github.com/nikrun/examples) repository contains complete projects that are built, tested, and run on a matrix of six runners.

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

To stamp a release with its CI build metadata, pass a SemVer version with `--build-version`. The version becomes `ProjectVersion` in the generated unit [nikmanifest](/docs/reference/manifest#generated-unit-nikmanifest) and the file version of the Windows `.exe` (see [windows](/docs/reference/manifest#windows)). `nik.yaml` stays untouched:

```yaml
      - name: Build Release
        run: nik build -p release --locked --build-version "1.4.2+build.${{ github.run_number }}"
```

### Cross-Compiling from a Single Runner

To produce binaries for several targets on one runner, pass `--target <cpu>-<os>` to `nik build`. See [Cross-Compiling](/docs/cross-compiling).

```yaml
      - name: Cross-Compile Release Binaries
        run: |
          nik build -p release --locked --target x86_64-win64
          nik build -p release --locked --target x86_64-linux
          nik build -p release --locked --target aarch64-linux
```

`nik` installs the required Target Units (`~/.nikrun/sdk/targetunits`), Cross-Tools (`~/.nikrun/sdk/crosstools`), and Sysroots (`~/.nikrun/sdk/sysroots`) on demand. Each Output goes to `.nik/bin/<target>/`.

### Caching the SDK and Packages

To keep downloaded SDK components and packages between workflow runs, combine the action with `actions/cache`:

```yaml
      - uses: actions/checkout@v7

      - uses: nikrun/github-setup@v1

      - name: Cache Nikrun SDK and Packages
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

### Action Inputs and Outputs

| Kind | Name | Description |
| :--- | :--- | :--- |
| **Input** | `channel` | Release channel to install: `stable` (default) or `insider`. |
| **Input** | `version` | Specific `nik` version or Git tag, for example `0.17.0` or `v0.17.0`. |
| **Input** | `nikrun-home` | Custom `NIKRUN_HOME` root directory. The action exports it to `GITHUB_ENV` when set. |
| **Output** | `version` | Resolved `nik` version tag, as reported by `nik self version`. |
| **Output** | `nik-path` | Absolute path to the installed `nik` binary (`nik.exe` on Windows). |
| **Output** | `nikrun-home` | Resolved `NIKRUN_HOME` root directory. |

## GitLab CI

This job installs only the `nik` binary, keeps the SDK and the package cache in the project directory, and caches both between pipelines:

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

## Next Steps

- [Cross-Compiling](/docs/cross-compiling): build for other targets from one runner.
- [Testing](/docs/testing): write tests and collect coverage.
- [Packages](/docs/packages): declare dependencies and keep `nik.lock` current.
