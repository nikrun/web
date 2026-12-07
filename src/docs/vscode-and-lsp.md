# VS Code Extension

**Nikrun — Free Pascal & Object Pascal** ([`nikrun/vscode`](https://github.com/nikrun/vscode)) is the official Visual Studio Code extension for Nikrun. It gives you live diagnostics, code navigation, SDK and profile switching, build tasks, a Test Explorer, and `nik.yaml` schema validation, with no path setup.

<NikDocMedia id="vscode" />

## Install

Install the extension from the VS Code Marketplace. It requires `nik` in `~/.nikrun/bin` or on `PATH`.

The extension activates automatically when a workspace contains `nik.yaml` / `nik.yml` or when you open an Object Pascal file (`.pas`, `.pp`, `.lpr`, `.dpr`, `.inc`).

## Features

- **Live Compiler Diagnostics:** Errors, warnings, notes, and hints appear as you type, even in unsaved buffers, and `nik.yaml` is validated live as well.
- **Code Navigation:** `Go to Definition` and `Go to Declaration` across project units, cached packages, and the bundled SDK `source/rtl` and `source/packages` sources, plus Outline, Breadcrumbs, and workspace-wide symbol search.
- **Hover, Completion & Signature Help:** Formatted declarations with PasDoc comments, context-aware completion, and parameter hints that respect the `defines`, `mode`, `modeSwitches`, and `includePaths` from `nik.yaml`.
- **Status-Bar Switchers & Commit-Aware Updates:** Click the FPC version in the status bar to switch `toolchain.fpc` in `nik.yaml`, install prebuilt SDKs, or see and apply commit-level SDK updates (`nik sdk update`). Click the profile item to toggle `debug`, `release`, or custom profiles.
- **`nik.yaml` Authoring:** `nik lsp` validates `program`, `library`, and `package` manifests with the same reader as `nik build` and offers hover and completion for keys and values, including Git, archive URL, local path, and override dependencies. No YAML extension is needed.
- **Duplicate-Free Build Tasks:** Built-in `nik: build` and `nik: build --clean` tasks (`Ctrl+Shift+B`). Diagnostics come from the language server only, so the *Problems* panel never shows duplicate markers.
- **Test Explorer:** Discovers fpcunit tests and runs them with live results (see [Testing](#testing)).
- **Syntax Highlighting:** Syntax highlighting for Free Pascal & Object Pascal.
- **Manifest Sync:** Watches `nik.yaml` and `nik.lock`, so dependency and flag changes take effect immediately, without silent background downloads.

## How It Works

The extension itself contains no Pascal analysis. The language server is built into the `nik` CLI as **`nik lsp`** (LSP 3.17), so one binary provides the compiler, SDK management, and editor intelligence. The extension launches `nik lsp` for the active profile and talks to it over `stdio`.

```text
VS Code  ⇄  Nikrun extension  ⇄  nik lsp (inside the nik binary)  →  nik.yaml, nik.lock, sdk-manifest.json
```

Because `nik lsp` reads `nik.yaml` and `sdk-manifest.json` directly, the editor and `nik build` share the same view of units, packages, defines, and SDK. See [Language Server (`nik lsp`)](#language-server-nik-lsp) for the details.

## Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`):

| Command | Action |
| :--- | :--- |
| `Nikrun: Initialize Project (nik init)` | Scaffolds `nik.yaml` (`program`, `library`, or `package`) in the open workspace folder. |
| `Nikrun: Select Project FPC Version or Install SDK` | Switches `toolchain.fpc` in `nik.yaml` or installs/updates an SDK in `~/.nikrun`. |
| `Nikrun: Update Installed SDKs (nik sdk update)` | Updates locally installed SDKs to the newest remote builds. |
| `Nikrun: Select Active Build Profile` | Switches the active `nik.yaml` profile for both `nik lsp` and `nik build`. |
| `Nikrun: Build Project (nik build)` | Compiles the project using the active profile. |
| `Nikrun: Clean & Rebuild Project (nik build --clean)` | Cleans the profile's build cache and forces a full rebuild. |
| `Nikrun: Run Tests (nik test)` | Runs all discovered tests (`nikrun.runTests`) with the active profile. |
| `Nikrun: Clean & Run Tests` | Cleans the test build cache and runs all tests (`nikrun.runTestsClean`). |
| `Nikrun: Refresh Tests` | Re-discovers tests for the Test Explorer (`nikrun.refreshTests`). |
| `Nikrun: Restart Language Server (nik lsp)` | Restarts the `nik lsp` background process. |
| `Nikrun: Show Language Server Output` | Opens the Nikrun Language Server output channel. |

## Testing

The extension registers a native **Test Explorer** (`vscode.tests.createTestController`). The tree (unit → class → method) is built from `nik test --list --json`, with run locations pointing at the method implementations. Running from the Testing view calls `nik test --json-stream`, so pass/fail state, failure messages with file and line, and captured output appear live. Memory leaks (`heaptrc`) fail the run and are reported in the summary.

The task type `nik` supports the command `test`, which runs `nik test --profile <profile> [filter...]` in the task group **Test**, so *Run Test Task* works out of the box.

See [Testing](/docs/testing) for the file convention and `nik.yaml` `test:` overlay.

## Settings

| Setting | Default | Description |
| :--- | :--- | :--- |
| `nikrun.cliPath` | `""` | Explicit path to `nik` (`nik.exe`). When empty, resolves `~/.nikrun/bin/nik` (or `$NIKRUN_HOME/bin/nik`) and `PATH` automatically. |
| `nikrun.nikrunHome` | `""` | Overrides `--nikrun-home` / `NIKRUN_HOME` (defaults to `~/.nikrun`). |
| `nikrun.profile` | `"debug"` | Active `nik.yaml` profile passed to `nik lsp`, `nik build`, and `nik test`. |
| `nikrun.lsp.enabled` | `true` | Enables or disables the `nik lsp` Language Server. |
| `nikrun.lsp.logFile` | `""` | File path passed to `nik lsp --log-file` for JSON-RPC debugging. |
| `nikrun.lsp.checkProjectOnSave` | `true` | Checks the whole project after each save (see [Project Check on Save](#project-check-on-save)); `false` starts `nik lsp --no-project-check`. |
| `nikrun.trace.server` | `"off"` | Traces JSON-RPC traffic in VS Code (`"off"`, `"messages"`, `"verbose"`). |

## Language Server (`nik lsp`)

`nik lsp` provides the project-aware Free Pascal & Object Pascal intelligence behind the extension features above:

- **Live Compiler Diagnostics:** Runs `ppc* -Cn` asynchronously in the background (with 250 ms debouncing) against unsaved editor buffers using an isolated overlay directory (`.nik/cache/<sdkId>/<profile>/lsp-build/overlay`), plus validation diagnostics on `nik.yaml`.
- **Project Check on Save:** After each save, checks the whole project as `nik build` compiles it, so errors also show up in files that no open file reaches.
- **`Go to Definition` & `Go to Declaration`:** Jumps between `interface` declarations and `implementation` bodies across project units, cached packages in `~/.nikrun/cache/pkg/`, and bundled SDK sources.
- **`Document Symbols` & `Workspace Symbols`:** Hierarchical symbols for units, classes, records, interfaces, methods, properties, constants, and routines.
- **`Hover`, `Completion` & `Signature Help`:** Formatted declarations with PasDoc, and context-aware completion that respects `defines`, `mode`, `modeSwitches`, and `includePaths`.
- **Non-Blocking Manifest & Lockfile Sync:** Reloads search paths and compiler flags whenever `nik.yaml` or `nik.lock` changes, resolving cached dependencies without background downloads.

### Project Check on Save

An open file is checked on its own, together with the units it uses. A unit that only the entry reaches, or a unit that uses the one you just changed, is not part of that check. So whenever a Pascal file or `nik.yaml` is saved, `nik lsp` also checks the whole project:

- **What:** the `entry` of `nik.yaml` with the compiler arguments of the active profile, exactly as `nik build` passes them, but without linking (`-Cn`). A `package` has no entry; its project check compiles the test runner that [`nik test`](/docs/testing) builds from the discovered test units. A package without tests has no project check.
- **Where:** in the cache of the editor checks (`.nik/cache/<sdkId>/<profile>/lsp-build`, for a package `lsp-test` with project-check units in `project/` and the runner sources in `runner/`). It never writes into the cache or the output directory of `nik build` and `nik test`, so a build running at the same time is not affected. Unsaved editor buffers are compiled from `overlay/`, like the checks of the open files.
- **When:** after the checks of the open files. Only one compiler runs at a time. A save or an edit while the project check runs stops it, and it runs again once the changed file has been checked; several saves in a row lead to a single run.
- **Which diagnostics are shown:** for a file open in the editor, its own check wins, because it sees the unsaved text. For every other file, `nik lsp` shows the errors of the project check together with those that checks of open files found there, each one once. Each check replaces only what it reported itself, so a fixed file is cleared by the next project check.

Turn it off with `nik lsp --no-project-check` (in VS Code: `"nikrun.lsp.checkProjectOnSave": false`). When the project has nothing to compile (no existing `entry`, a package without tests), the server logs the reason once.

### Generated Unit `nikmanifest`

The unit [`nikmanifest`](/docs/reference/manifest#generated-unit-nikmanifest) that `nik build` generates from `nik.yaml` is generated by `nik lsp` as well (into `.nik/cache/<sdkId>/<profile>/lsp-build/gen/`, without the Windows resource), so `uses nikmanifest;` and its constants such as `ProjectVersion` resolve in the editor without building first.

### Test Context

A document whose file name matches the [test convention](/docs/testing#test-unit-convention) (`*_test.pas`, `*.test.pas`, and so on) is analyzed in a separate **test context**: the base project plus `test.build` `unitPaths` and `defines` and `test.dependencies`, cached in `.nik/cache/<sdkId>/<profile>/lsp-test`. All other documents keep the main context, so production code can never depend on test units.

### Other Editors

Any editor with an LSP client (Neovim, Helix, Zed, Sublime Text, Emacs) can launch `nik lsp` directly over `stdio` or TCP:

```bash
# Standard input/output (default)
nik lsp --stdio --profile debug

# TCP socket on 127.0.0.1:<port> with protocol trace logging
nik lsp --socket 10090 --log-file .nik/lsp.log
```

Set the workspace root to the directory containing `nik.yaml`. `nik lsp` takes the project from `--manifest` or from the `nik.yaml` in the workspace folder the editor sends (`workspaceFolders`, `rootUri`), never from a parent folder or its own working directory; without a `nik.yaml` there, it runs without a project. Most clients find that folder through a root marker, for example `root_markers = { 'nik.yaml' }` in Neovim or `roots = ["nik.yaml"]` in Helix.
