# VS Code & Language Server

Nikrun ships a built-in Language Server (**`nik lsp`**, implementing LSP 3.17) inside the `nik` binary and an official Visual Studio Code extension. Because `nik lsp` reads `nik.yaml` and `sdk-manifest.json` directly, code intelligence works out of the box with zero path setup.

## Language Server Capabilities (`nik lsp`)

`nik lsp` provides project-aware Free Pascal & Object Pascal language intelligence out of the box:

- **Live Compiler Diagnostics:** Runs `ppc* -Cn` asynchronously in the background (with 250 ms debouncing) against unsaved editor buffers using an isolated overlay directory (`.nik/cache/<sdkId>-<profile>-lsp/overlay`), reporting exact errors, warnings, notes, and hints as you type—plus live validation diagnostics on `nik.yaml`.
- **`Go to Definition` & `Go to Declaration`:** Jump seamlessly between `interface` declarations and `implementation` bodies across project units, cached packages in `~/.nikrun/cache/pkg/`, and bundled SDK `source/rtl` and `source/packages` sources.
- **`Document Symbols` & `Workspace Symbols`:** Hierarchical Outline and Breadcrumbs for units, classes, records, interfaces, methods, properties, constants, and routines, plus fast workspace-wide symbol search.
- **Formatted `Hover` & PasDoc:** Displays cleanly formatted Object Pascal declarations alongside extracted PasDoc and source comments.
- **`Completion` & `Signature Help`:** Context-aware identifier and member completion plus callable parameter hints that respect active `defines`, dialect `mode`, `modeSwitches`, and `includePaths` from `nik.yaml`.
- **Non-Blocking Manifest & Lockfile Sync:** Automatically reloads search paths and compiler flags whenever `nik.yaml` or `nik.lock` changes on disk, resolving cached dependencies without silent background network downloads.

### Test Context in `nik lsp`

A document whose file name matches the [test convention](/docs/testing#test-unit-convention) (`*_test.pas`, `*.test.pas`, and so on) is analyzed in a separate **test context**: the base project plus `test.build` `unitPaths` and `defines` and `test.dependencies`, cached in `.nik/cache/<sdkId>-<profile>-lsp-test`. All other documents keep the main context, so production code can never depend on test units.

## Extension
Install **Nikrun — Free Pascal & Object Pascal** ([`nikrun/vscode`](https://github.com/nikrun/vscode)) from the VS Code Marketplace (requires `nik` installed in `~/.nikrun/bin` or on `PATH`).

The extension activates automatically whenever a workspace contains `nik.yaml` / `nik.yml` or an Object Pascal file (`.pas`, `.pp`, `.lpr`, `.dpr`, `.inc`) is opened.

### Features

- **Zero-Config `nik lsp` Integration:** Automatically launches `nik lsp` for the active profile and watches `nik.yaml` and `nik.lock` so dependency and flag updates take effect immediately.
- **Status-Bar Switchers & Commit-Aware Updates:** Click the FPC version in the status bar to switch `toolchain.fpc` in `nik.yaml`, install prebuilt SDKs, or see and apply commit-level SDK updates (`nik sdk update`); click the profile item to toggle `debug`, `release`, or custom profiles (reloading `nik lsp` automatically).
- **`nik.yaml` Schema Validation:** Bundled JSON Schema validation and autocompletion for `program`, `library`, and `package` manifests—including Git, archive URL, local path, and override dependencies (integrates automatically with the Red Hat YAML extension).
- **Duplicate-Free Build Tasks:** Built-in `nik: build` and `nik: build --clean` tasks (`Ctrl+Shift+B`). When `nik lsp` is enabled, diagnostic ownership stays with `nik lsp` so the *Problems* panel never shows duplicate markers.
- **Test Explorer:** Discovers fpcunit tests via `nik test --list --json` and runs them with `nik test --json-stream` (see [Testing](#testing)).
- **Modern Object Pascal Grammar:** Syntax highlighting supporting `&`-escaped identifiers, dotted unit/member names, structured compiler directives, and attributes.

### Commands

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

### Testing

The extension registers a native **Test Explorer** (`vscode.tests.createTestController`). The tree (unit → class → method) is built from `nik test --list --json`, with run locations pointing at the method implementations. Running from the Testing view calls `nik test --json-stream`, so pass/fail state, failure messages with file and line, and captured output appear live. Memory leaks (`heaptrc`) fail the run and are reported in the summary.

The task type `nik` supports the command `test`, which runs `nik test --profile <profile> [filter...]` in the task group **Test**, so *Run Test Task* works out of the box.

See [Testing](/docs/testing) for the file convention and `nik.yaml` `test:` overlay.

### Settings
| Setting | Default | Description |
| :--- | :--- | :--- |
| `nikrun.cliPath` | `""` | Explicit path to `nik` (`nik.exe`). When empty, resolves `~/.nikrun/bin/nik` (or `$NIKRUN_HOME/bin/nik`) and `PATH` automatically. |
| `nikrun.nikrunHome` | `""` | Overrides `--nikrun-home` / `NIKRUN_HOME` (defaults to `~/.nikrun`). |
| `nikrun.profile` | `"debug"` | Active `nik.yaml` profile passed to `nik lsp`, `nik build`, and `nik test`. |
| `nikrun.lsp.enabled` | `true` | Enables or disables the `nik lsp` Language Server. |
| `nikrun.lsp.logFile` | `""` | File path passed to `nik lsp --log-file` for JSON-RPC debugging. |
| `nikrun.trace.server` | `"off"` | Traces JSON-RPC traffic in VS Code (`"off"`, `"messages"`, `"verbose"`). |

## Other Editors

Any editor with an LSP client (Neovim, Helix, Zed, Sublime Text, Emacs) can launch `nik lsp` directly over `stdio` or TCP:

```bash
# Standard input/output (default)
nik lsp --stdio --profile debug

# TCP socket on 127.0.0.1:<port> with protocol trace logging
nik lsp --socket 10090 --log-file .nik/lsp.log
```

Set the workspace root to the directory containing `nik.yaml`.
