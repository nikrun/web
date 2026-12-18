# VS Code Extension

**Nikrun — Free Pascal & Object Pascal** ([`nikrun.nikrun`](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun) · [`nikrun/vscode`](https://github.com/nikrun/vscode)) is the official Visual Studio Code extension for Nikrun. It gives you live diagnostics, semantic highlighting, code navigation, `F5` debugging, instant builds, a Test Explorer with continuous run and code coverage, zero-config MCP integration for VS Code Chat, a Nikrun sidebar (Projects, Dependencies, SDK), Language Status switchers, and `nik.yaml` validation—without manually configuring compiler, SDK, or source paths.

## Install

**Nikrun for VS Code** requires the [`nik` CLI](/docs/installation) (**0.6.0 or newer** — install on Windows via `winget install Nikrun.Cli` or `irm https://nikrun.dev/install.ps1 | iex`, and on Linux/macOS via `curl -fsSL https://nikrun.dev/install.sh | bash`) in `~/.nikrun/bin` or on `PATH` (or configured via [`nikrun.cliPath`](#settings)).

- **Visual Studio Marketplace / VS Code UI:** Open the **Extensions** view (<NikOs win="Ctrl+Shift+X" linux="Ctrl+Shift+X" macos="Cmd+Shift+X" />), search for **`nikrun.nikrun`** (*Nikrun — Free Pascal & Object Pascal*), and click **Install** — or install directly from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun) (publisher: [`nikrun`](https://marketplace.visualstudio.com/publishers/nikrun)).
- **Terminal (`code` CLI):**
  ```bash
  code --install-extension nikrun.nikrun
  ```
- **`insider` Pre-Releases & Offline `.vsix`:** Pre-release `.vsix` packages built from the latest verified commits (alongside `stable` `.vsix` archives and CycloneDX SBOMs) are also available on [GitHub Releases](https://github.com/nikrun/vscode/releases) (`code --install-extension nikrun-vscode-<version>.vsix` or **Extensions: Install from VSIX...**).

The extension activates automatically when a workspace contains `nik.yaml` / `nik.yml` or when you open an Object Pascal file (`.pas`, `.pp`, `.lpr`, `.dpr`, `.inc`). To start a new project directly from VS Code, run `Nikrun: Initialize Project (nik init)` from the Command Palette (or use the `{}` Language Status prompt when no `nik.yaml` is present).

## How It Works

The extension itself contains no separate Pascal parser, compiler logic, or manifest reader. It delegates everything to your installed `nik` CLI for the active project and profile: editor intelligence via [`nik lsp`](/docs/reference/cli#lsp), debugging via `nik dap`, and builds and tests via [`nik build`](/docs/reference/cli#build) and [`nik test`](/docs/reference/cli#test).

Because every feature reads `nik.yaml`, `nik.lock`, and your installed SDK components through the same `nik` binary, the editor, debugger, Test Explorer, and terminal builds always share the exact same view of units, packages, defines, and compilers.

## Features

### Editing & Code Intelligence

- **Syntax highlighting, folding & file icons:** dedicated Object Pascal grammar for `.pas`, `.pp`, `.lpr`, `.dpr`, and `.inc` (supporting `&`-escaped identifiers, dotted unit/member names, compiler directives, and attributes), light/dark file icons, code folding (`begin`/`end`, `try`/`except`/`finally`, `class`/`record`, `{$REGION}`), auto-closing pairs, and indentation rules.
- **Live compiler diagnostics:** real Free Pascal compiler errors, warnings, notes, and hints as you type, including unsaved changes and Project Check on Save.
- **Code navigation:** `Go to Definition` and `Go to Declaration` across project units, cached packages, and bundled Free Pascal RTL and standard package sources, plus Outline, Breadcrumbs, and workspace-wide symbol search.
- **Hover, Completion & Signature Help:** formatted declarations with PasDoc comments, Free Pascal compiler directive hover (`{$...}` and `(*$...*)`, including short switches like `{$H+}`/`{$R+}`, `{$mode ...}`, and `{$modeswitch ...}`) showing Markdown documentation, current toggle state (`enabled`, `disabled`, or `default`), and the matching `nik.yaml` setting, plus context-aware completion respecting `nik.yaml` defines, mode, mode switches, and include paths.
- **Semantic highlighting:** colors namespaces, types, classes, records, interfaces, enums, enum members, generic type parameters, parameters, variables, properties, functions, and methods based on resolved declarations. Structural keywords (`end` on `record`/`class`/`interface`/`unit`, `of` in `array`/`set`/`file`/`class`, `helper for`, `reference to`, and variant-record `case`/`of`) stay visually distinct from control-flow keywords, `deprecated` symbols appear struck through, and unused or unreachable code is dimmed.
- **Inactive Regions Dimming:** dims inactive `{$IFDEF}`, `{$IF}`, and `{$ELSE}` blocks for the active `nik.yaml` profile (`nikrun.inactiveRegions.enabled` / `nikrun.inactiveRegions.opacity`).
- **Inlay Hints:** displays inline hints for call-site parameter names and `var`/`out`/`constref` pass modes, closing `{$ENDIF}` directives and long procedure, method, control-flow (`if`, `while`, `for`, `case`, `try`, `with`), and `class`/`record` `end;` blocks, enum ordinal values, untyped `const` literal types, and `nik.yaml` compiler/lockfile/local-path status — configured live under `nikrun.inlayHints.*` (and honoring VS Code's `editor.inlayHints.enabled`).

<NikDocMedia id="vscode" />

### `nik.yaml` Authoring & Manifest Sync

- **Live validation:** checks `program`, `library`, and `package` manifests using the same validation rules as `nik build` — no third-party YAML extension required. Search-path lists (`unitPaths`, `includePaths`, `libraryPaths`, `objectPaths`, `resourcePaths`, and local or cached dependency `unitPaths` / `includePaths`) are checked segment by segment: missing directories highlight only the first missing path segment as a warning, and entries pointing to a file instead of a directory are reported as errors.
- **Manifest intelligence:** hover docs with Free Pascal compiler flag mappings and compiler/`nik.lock` status, inline inlay hints for compiler install status, locked dependency versions, and local paths (`nikrun.inlayHints.manifestHints`), context-aware completion (keys, enums, paths, local and online FPC versions, plus the `windows`, `windows.info`, and `windows.manifest` sections including `.ico`/manifest/resource paths and `executionLevel`/`dpiAwareness`/`supportedOS`/`info.flags` enums across root, `targets`, and `profiles` overlays), Outline, and `Go to Definition` into `.pas` entry files and package manifests.
- **Live sync:** watches `nik.yaml`, `nik.lock`, and workspace file/directory changes so dependency, flag, and search-path updates (such as creating or renaming a folder) take effect immediately without silent background downloads, and preconfigures Explorer file nesting (`nik.lock` under `nik.yaml` when `explorer.fileNesting.enabled` is turned on).
- **Package fetch & update:** run `Nikrun: Fetch Packages (nik pkg fetch)` or `Nikrun: Update Packages (nik pkg update)` from the Command Palette with cancellable VS Code progress notifications, updating editor intelligence automatically when complete.

### Debugging

- **Zero-config `F5`:** press `F5` without a `launch.json` to build the active `nik.yaml` profile and start debugging immediately.
- **Full Pascal debugging:** source breakpoints (with conditions and hit counts), call stacks, locals and variable expansion (records, classes, static and dynamic arrays, sets, pointers), watch expressions, stepping, and breaking on raised Pascal exceptions.
- **Configurable launches:** optional `launch.json` (`type: "nik"`) with built-in snippets (*Launch Project*, *Launch Executable*), `args`, `cwd`, `env`, `stopOnEntry`, `buildBeforeLaunch`, and console mode (`externalTerminal` or `internalConsole`).
- **macOS note:** on macOS, the Debug Console does not currently capture program stdout or accept stdin; breakpoints, stepping, variables, watches, and exceptions work as expected.

<NikDocMedia id="vscode-debugging" />

#### `launch.json` Configuration

For custom arguments, environment variables, profiles, or console settings, add a `.vscode/launch.json` file (all fields except `type`, `request`, and `name` are optional):

```jsonc
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "nik",
      "request": "launch",
      "name": "Debug MyApp (--verbose)",
      "profile": "debug",
      "manifest": "${workspaceFolder}/nik.yaml",
      // Optional: omit to launch the binary resolved from nik.yaml
      // "program": "${workspaceFolder}/.nik/bin/myapp",
      "cwd": "${workspaceFolder}",
      "args": ["--verbose", "--port", "8080"],
      "env": {
        "APP_ENV": "dev"
      },
      "stopOnEntry": false,
      "buildBeforeLaunch": true,
      "console": "externalTerminal"
    }
  ]
}
```

| Parameter | Default | Description |
| :--- | :--- | :--- |
| `profile` | Active `nikrun.profile` (`"debug"`) | Named `nik.yaml` profile to build and debug. |
| `manifest` | Active project's `nik.yaml` | Path to `nik.yaml` or a project directory (relative to `${workspaceFolder}` or absolute). |
| `program` | *(resolved from `nik.yaml`)* | Optional path to a compiled executable; when omitted, Nikrun resolves the binary from `nik.yaml`. |
| `cwd` | `${workspaceFolder}` *(or project dir)* | Working directory of the debugged program. |
| `args` | `[]` | Command-line arguments passed to the debugged program. |
| `env` | `{}` | Additional environment variables passed to the debugged program. |
| `stopOnEntry` | `false` | Pause automatically at the program entry point after launching. |
| `buildBeforeLaunch` | `true` *(unless `program` or `preLaunchTask` is set)* | Run `nik build` automatically before starting the debug session. |
| `console` | `nikrun.dap.console` (`"externalTerminal"`) | `"externalTerminal"` (own terminal window, required for interactive terminal apps) or `"internalConsole"` (VS Code Debug Console). |

### Testing

- **Native Test Explorer & Editor Gutter Controls:** displays a `Unit → Class → Method` tree in the Testing sidebar, attaches gutter run/debug/coverage controls directly to `unit`, `TTestCase` class, and `published` method lines, and streams test results live — including captured output, build diagnostics, and memory-leak checks.
- **Expected/Actual Diffs & Call Stacks:** renders `fpcunit` comparison failures (`AssertEquals`) as native side-by-side **Expected / Actual** diffs in the inline failure peek together with clickable, symbolized Pascal stack frames—both in standard runs and in debug sessions.
- **Debug Tests:** debug individual or selected tests directly from the Test Explorer or editor gutter so breakpoints pause in both tests and production code (on macOS, debugged test results do not yet appear in the Test Explorer).
- **Auto-refresh & tasks:** automatically refreshes the tree when project Pascal sources or `nik.yaml` change (`nikrun.test.autoRefresh`), and provides the `nik` test task (`command: "test"`, optional `coverage` and `filter`) in the **Test** task group.

<NikDocMedia id="vscode-testing" />

#### Continuous Run (Watch Mode)

Click the **eye icon (*Start Continuous Run*)** in the Test Explorer toolbar—or on any individual unit, `TTestCase` class, or test method—to re-run tests automatically in the background whenever you save (<NikOs win="Ctrl+S" linux="Ctrl+S" macos="Cmd+S" />):

- **Targeted sub-second feedback:** scope Continuous Run to the single unit or method you are actively editing so saves recompile and verify in ~1 second even in large projects.
- **Smooth background runs:** batches rapid multi-file saves, runs without overlapping, picks up newly added test methods automatically, and suppresses modal error popups on intermediate compile errors while you are editing.
- **Live Coverage watch mode:** Continuous Run works with both **Run Tests** and **Run with Coverage**, keeping editor coverage highlights up to date on every save.

<NikDocMedia id="vscode-continuous-run" />

#### Code Coverage & Inline Execution Counts

Run all or selected tests with the **Run with Coverage** profile (toolbar button, gutter context menu, or `Nikrun: Run Tests with Coverage`) to inspect native Free Pascal code coverage:

- **Test Coverage view & Explorer bars:** displays statement, branch, and declaration coverage percentages per unit in the Testing sidebar and Explorer file tree.
- **Inline hit counts:** toggle **Inline Coverage** in the editor toolbar to display execution counters (`1x`, `16x`) inline next to covered statements while highlighting untested statements and branches in red.
- **Per-test coverage attribution:** filter the **Test Coverage** tree by a single test case to inspect the exact lines and branches exercised by that test alone.

<NikDocMedia id="vscode-coverage" />

See [Testing](/docs/testing) for the test unit convention, `nik.yaml` `test:` overlay, and `--coverage-lcov` CI export.

### Builds & Tasks

- **Instant <NikOs win="Ctrl+Shift+B" linux="Ctrl+Shift+B" macos="Cmd+Shift+B" />:** builds immediately with the active `nik.yaml` profile without a task-picker dialog; a custom default build task in `tasks.json` always takes precedence.
- **Task provider:** contributes the `nik` task type (`build` and `test`, with `profile`, `clean`, `coverage`, `manifest`, and `filter` options) alongside `nik-fpc` and `nik-manifest` problem matchers.

### Built-In MCP Server (VS Code Chat)

In workspaces containing `nik.yaml`, **Nikrun for VS Code** (`nikrun.nikrun`) automatically registers Nikrun's built-in [Model Context Protocol (MCP) server](/docs/ai-agents#mcp-server-nik-mcp) with VS Code Chat (`nikrun.mcp.enabled`, enabled by default)—giving AI coding agents zero-config access to project structure, the `nik.yaml` schema, unit outlines, symbol definitions, and compiler checks for the active project and profile without manual `mcp.json` files.

### Sidebar

When a workspace contains at least one `nik.yaml` (or `nik.yml`), clicking the **Nikrun** icon in the Activity Bar opens three sidebar views:

- **Projects:** lists all discovered `nik.yaml` manifests across subfolders and multi-root workspace folders, displaying project kind (`program`, `library`, or `package`), the active project marker, profiles, entry file, and resolved FPC/compiler status. Provides inline and toolbar actions to activate a project, switch profiles, build or clean-rebuild, and open `nik.yaml`.
- **Dependencies:** lists direct, transitive, and `test`-scoped dependencies of the active project with resolved versions/commits and cache status (flagging uncached or missing packages). Provides toolbar and inline actions to fetch packages, update all or individual Git packages, open package directories, and reveal paths in the file explorer.
- **SDK:** lists installed Free Pascal Compilers alongside Target Units, Cross-Tools, and Sysroots with per-component disk usage and update indicators, plus actions to install, update (single or all Compilers), uninstall SDK components, and reveal paths in the file explorer.

<NikDocMedia id="vscode-sidebar" />

### Language Status, Profiles & SDK

- **Native `{}` Language Status:** integrates into VS Code's Language Status menu (shown only when editing Object Pascal files, `nik.yaml`, or `nik.lock`) rather than cluttering the global status bar.
- **Compiler status & updates:** displays the resolved FPC version, target, and Compiler build for the active profile, offers one-click installation when a required Compiler is missing, and notifies you when newer Compiler builds are available — all with cancellable VS Code progress notifications and automatic workspace refresh on completion.
- **Unified profile switching:** switches between `debug`, `release`, and custom `nik.yaml` profiles for code intelligence, builds, tests, and debugging together, flagging removed or invalid profiles instead of silently replacing them.

<NikDocMedia id="vscode-profiles" />

### Subfolder Projects & Multi-Root Workspaces

- **Automatic discovery:** finds every `nik.yaml` / `nik.yml` across subfolders (e.g. `example/hello/nik.yaml`) and multi-root workspace folders, skipping `.nik`, `.git`, and `node_modules`.
- **Editor-driven active project:** automatically switches the active project for code intelligence, builds, tests, debugging, and Language Status based on the open file (reloading the workspace context only when crossing project boundaries).
- **Manual switching:** pick a project explicitly via `Nikrun: Select Project` or the Language Status menu when multiple manifests exist.

### Security & Diagnostics

- **Workspace Trust & safe CLI resolution:** disabled in untrusted workspaces (VS Code Workspace Trust); resolves `nik` strictly from `nikrun.cliPath`, `~/.nikrun/bin` (<NikOs win="%NIKRUN_HOME%\bin" unix="$NIKRUN_HOME/bin" />), or `PATH` — never from inside workspace folders.
- **Resilience & logging:** automatic recovery if the background analyzer exits unexpectedly, a dedicated output channel, and optional trace/log files (`nikrun.lsp.logFile`, `nikrun.dap.logFile`, `nikrun.trace.server`).

## Commands

Open the Command Palette (<NikOs win="Ctrl+Shift+P" linux="Ctrl+Shift+P" macos="Cmd+Shift+P" />):

| Command | Action |
| :--- | :--- |
| `Nikrun: Initialize Project (nik init)` | Scaffolds `nik.yaml` (`program`, `library`, or `package`) in the open workspace folder. |
| `Nikrun: Open nik.yaml` | Opens the active project's `nik.yaml` manifest. |
| `Nikrun: Select Project` | Switches the active Nikrun project when multiple manifests exist in the workspace. |
| `Nikrun: Select Active Profile` | Switches the active `nik.yaml` profile across code intelligence, builds, tests, and debugging. |
| `Nikrun: Install Free Pascal Compiler (nik sdk install)` | Installs a prebuilt Free Pascal Compiler into `~/.nikrun/sdk/compilers` with a cancellable progress notification. |
| `Nikrun: Update Installed Compilers (nik sdk update)` | Updates locally installed Compilers to the newest remote builds with a cancellable progress notification. |
| `Nikrun: Fetch Packages (nik pkg fetch)` | Downloads and verifies all `nik.yaml` dependencies and syncs `nik.lock` with a cancellable progress notification. |
| `Nikrun: Update Packages (nik pkg update)` | Upgrades locked dependencies in `nik.lock` to the newest compatible versions with a cancellable progress notification. |
| `Nikrun: Build Project (nik build)` | Compiles the active project using the active profile. |
| `Nikrun: Clean & Rebuild Project (nik build --clean)` | Cleans the profile's build cache and forces a full rebuild. |
| `Nikrun: Run Tests (nik test)` | Runs all discovered tests with the active profile. |
| `Nikrun: Run Tests with Coverage (nik test --coverage)` | Runs all discovered tests with statement, branch, and declaration coverage and opens the Test Coverage view. |
| `Nikrun: Clean & Run Tests (nik test --clean)` | Cleans the test build cache and runs all tests. |
| `Nikrun: Refresh Tests` | Re-discovers tests for the Test Explorer. |
| `Nikrun: Refresh Sidebar` | Refreshes the `Projects`, `Dependencies`, and `SDK` views in the Nikrun sidebar. |
| `Nikrun: Restart Language Server (nik lsp)` | Restarts the Nikrun Language Server. |
| `Nikrun: Show Language Server Output` | Opens the Nikrun Language Server output channel. |

## Settings

| Setting | Default | Description |
| :--- | :--- | :--- |
| `nikrun.cliPath` | `""` | Explicit path to <NikOs win="nik.exe" unix="nik" />. When empty, resolves `~/.nikrun/bin/nik` (or <NikOs win="%NIKRUN_HOME%\bin\nik.exe" unix="$NIKRUN_HOME/bin/nik" />) and `PATH` automatically. |
| `nikrun.nikrunHome` | `""` | Custom Nikrun home directory (overrides `NIKRUN_HOME`; defaults to `~/.nikrun`). |
| `nikrun.profile` | `"debug"` | Active `nik.yaml` profile used for code intelligence, builds, tests, and debugging. |
| `nikrun.lsp.enabled` | `true` | Enables or disables the Nikrun Language Server. |
| `nikrun.lsp.checkProjectOnSave` | `true` | Checks the whole project after each save (see [Project Check on Save](/docs/reference/cli#project-check-on-save)). |
| `nikrun.lsp.logFile` | `""` | Optional file path for Language Server diagnostic logs. |
| `nikrun.dap.console` | `"externalTerminal"` | Default console mode when debugging (`"externalTerminal"` or `"internalConsole"`; Debug Tests always use `"internalConsole"`). |
| `nikrun.dap.logFile` | `""` | Optional file path for debugger diagnostic logs. |
| `nikrun.inactiveRegions.enabled` | `true` | Dims inactive conditional compilation blocks (`{$IFDEF}`, `{$IF}`, `{$ELSE}`) for the active profile. |
| `nikrun.inactiveRegions.opacity` | `0.5` | Opacity (`0.1`–`1`) applied to inactive conditional compilation blocks. |
| `nikrun.inlayHints.parameterNames` | `"literals"` | Parameter name inlay hints at Free Pascal call sites (`"none"`, `"literals"`, or `"all"`). |
| `nikrun.inlayHints.parameterPassMode` | `true` | Shows `var`, `out`, and `constref` pass-mode inlay hints at Free Pascal call sites. |
| `nikrun.inlayHints.blockEndings` | `true` | Shows closing inlay hints after `{$ENDIF}` directives and long procedure, method, control-flow (`if`, `while`, `for`, `case`, `try`, `with`), and `class`/`record` `end;` blocks. |
| `nikrun.inlayHints.blockEndingMinLines` | `15` | Minimum line span (`>= 1`) of a procedure, method, control-flow, or type block before an `end;` inlay hint is shown (set to `1` to show hints on all blocks). |
| `nikrun.inlayHints.enumValues` | `true` | Shows inferred ordinal value inlay hints on enumeration members. |
| `nikrun.inlayHints.constTypes` | `true` | Shows inferred literal type inlay hints on untyped `const` declarations. |
| `nikrun.inlayHints.manifestHints` | `true` | Shows compiler install status, `nik.lock` version, and local path inlay hints in `nik.yaml`. |
| `nikrun.test.autoRefresh` | `true` | Automatically refreshes the Test Explorer when project Pascal sources or `nik.yaml` change. |
| `nikrun.mcp.enabled` | `true` | Automatically registers Nikrun's built-in MCP server with VS Code Chat in Nikrun workspaces (`nik.yaml`). |
| `nikrun.trace.server` | `"off"` | Logs communication between VS Code and the Language Server (`"off"`, `"messages"`, `"verbose"`). |
