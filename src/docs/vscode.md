# VS Code

The **Nikrun — Free Pascal & Object Pascal** extension is the official Visual Studio Code extension for Nikrun. [Install it from the Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun). It adds live diagnostics, semantic highlighting, code navigation, F5 debugging, instant builds, a Test Explorer with continuous run and code coverage, MCP integration for VS Code Chat, a Nikrun sidebar, Language Status switchers, and validation of the project manifest. You do not configure the compiler, SDK, or source paths by hand.

This page shows how to work with Nikrun in VS Code. Commands and settings are listed in the [Reference](#reference) at the end.

## Install

Install `nik` first, then add the extension (`nikrun.nikrun`) in one of these ways. Update and uninstall steps are in [Installation](/docs/installation#vs-code-extension).

### Terminal

```bash
code --install-extension nikrun.nikrun
```

### Marketplace

Open the [Nikrun extension](https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun) page on the Visual Studio Marketplace and click **Install**.

### Extensions View

Open the Extensions view (<NikOs win="Ctrl+Shift+X" linux="Ctrl+Shift+X" macos="Cmd+Shift+X" />), search for **nikrun.nikrun** (*Nikrun — Free Pascal & Object Pascal*), and click **Install**.

### Manual Download

Pre-release (insider) and stable `.vsix` files, with CycloneDX SBOMs, are available on [GitHub Releases](https://github.com/nikrun/vscode/releases). Install one with **Extensions: Install from VSIX...** in the Command Palette, or from the terminal:

```bash
code --install-extension nikrun-vscode-<version>.vsix
```

## How It Works

The extension activates when a workspace contains `nik.yaml` (or `nik.yml`) or when you open an Object Pascal file (`.pas`, `.pp`, `.lpr`, `.dpr`, `.inc`). It has no Pascal parser, compiler logic, or manifest reader of its own. It delegates everything to the installed `nik` CLI for the active project and profile: editor intelligence to [nik lsp](/docs/reference/cli#lsp), debugging to `nik dap`, and builds and tests to [nik build](/docs/reference/cli#build) and [nik test](/docs/reference/cli#test).

The extension therefore requires the `nik` CLI. Follow the [installation guide](/docs/installation) first. The extension finds `nik` in `~/.nikrun/bin`, on `PATH`, or through the `nikrun.cliPath` [setting](#settings).

Because every feature reads `nik.yaml`, the lockfile, and your installed SDK through the same `nik` binary, the editor, debugger, Test Explorer, and terminal builds share the same view of units, packages, defines, and Compilers.

## Writing Code

### Editing and Code Intelligence

- **Syntax highlighting, folding, and file icons:** A dedicated Object Pascal grammar for `.pas`, `.pp`, `.lpr`, `.dpr`, and `.inc` files. It supports `&`-escaped identifiers, dotted unit and member names, compiler directives, and attributes. Folding covers begin/end, try/except/finally, class/record, and `{$REGION}`. Light and dark file icons, auto-closing pairs, and indentation rules are included.
- **Live compiler diagnostics:** Real Free Pascal compiler errors, warnings, notes, and hints as you type, including unsaved changes, plus Project Check on Save.
- **Code navigation:** Go to Definition and Go to Declaration across project units, cached packages, and the bundled Free Pascal RTL and standard package sources. Outline, Breadcrumbs, and workspace-wide symbol search work as well.
- **Hover, completion, and signature help:** Hover shows formatted declarations with PasDoc comments. Hovering a compiler directive (`{$...}` or `(*$...*)`, including short switches such as `{$H+}`, `{$mode ...}`, and `{$modeswitch ...}`) shows its documentation, its current state (enabled, disabled, or default), and the matching `nik.yaml` setting. Completion respects the defines, mode, mode switches, and include paths from `nik.yaml`.
- **Semantic highlighting:** Colors namespaces, types, classes, records, interfaces, enums, enum members, generic type parameters, parameters, variables, properties, functions, and methods based on resolved declarations. Structural keywords stay distinct from control-flow keywords, deprecated symbols are struck through, and unused or unreachable code is dimmed.
- **Inactive region dimming:** Dims inactive `{$IFDEF}`, `{$IF}`, and `{$ELSE}` blocks for the active profile.
- **Inlay hints:** Inline hints for call-site parameter names and pass modes (`var`, `out`, `constref`), closing `{$ENDIF}` directives, the end of long procedures, methods, control-flow blocks, and class or record declarations, enum ordinal values, untyped constant types, and manifest status (compiler, lockfile, local paths). Hints are configured under the `nikrun.inlayHints.*` settings and honor the VS Code option `editor.inlayHints.enabled`.

<NikDocMedia id="vscode" />

### Editing the Project Manifest

- **Live validation:** Checks `program`, `library`, and `package` manifests with the same rules as `nik build`, without a third-party YAML extension. Search-path lists (unit, include, library, object, and resource paths, including those of local or cached dependencies) are checked segment by segment. A missing directory highlights only its first missing segment as a warning, and an entry that points to a file instead of a directory is an error.
- **Manifest intelligence:** Hover docs show the matching Free Pascal compiler flags and the compiler and lockfile status. Inlay hints show compiler install status, locked dependency versions, and local paths. Completion covers keys, enums, paths, and local and online Free Pascal versions, including the `windows`, `windows.info`, and `windows.manifest` sections (icon, manifest, and resource paths and their enums) in the root, `targets`, and `profiles` overlays. Outline and Go to Definition work as well, and lead into `.pas` entry files and package manifests.
- **Live sync:** Watches `nik.yaml`, the lockfile, and workspace file and directory changes, so dependency, flag, and search-path updates (such as creating or renaming a folder) take effect immediately, without silent background downloads. It also sets up Explorer file nesting, which places the lockfile under `nik.yaml` when `explorer.fileNesting.enabled` is on.
- **Package fetch and update:** Run **Nikrun: Fetch Packages** or **Nikrun: Update Packages** from the Command Palette. Both show a cancellable progress notification and refresh editor intelligence when they finish. See [Packages](/docs/packages).

## Debugging

Press F5 without a `launch.json` to build the active profile and start debugging immediately.

- **Full Pascal debugging:** Source breakpoints (with conditions and hit counts), call stacks, locals and variable expansion (records, classes, static and dynamic arrays, sets, pointers), watch expressions, stepping, and breaking on raised Pascal exceptions.
- **Configurable launches:** An optional `launch.json` with `type: "nik"` provides snippets for launching the project or an executable and supports arguments, working directory, environment, stop on entry, build before launch, and the console mode.
- **macOS:** The Debug Console does not currently capture program stdout or accept stdin. Breakpoints, stepping, variables, watches, and exceptions work as expected.

<NikDocMedia id="vscode-debugging" />

### Launch Configuration

For custom arguments, environment variables, profiles, or console settings, add a `.vscode/launch.json` file. All fields except `type`, `request`, and `name` are optional:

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

## Testing

The extension adds your tests to the native Test Explorer. For the test unit convention, the `test:` overlay in `nik.yaml`, and CI export of coverage, see [Testing](/docs/testing).

- **Test Explorer and gutter controls:** A Unit, Class, Method tree in the Testing sidebar. Run, debug, and coverage controls appear in the editor gutter on unit, test case class, and published method lines. Results stream in live, including captured output, build diagnostics, and memory-leak checks.
- **Expected/Actual diffs and call stacks:** fpcunit comparison failures (such as AssertEquals) appear as native side-by-side **Expected / Actual** diffs in the inline failure peek, with clickable, symbolized Pascal stack frames. This works in normal runs and in debug sessions.
- **Debug Tests:** Debug single or selected tests from the Test Explorer or the gutter. Breakpoints pause in both tests and production code. On macOS, debugged test results do not yet appear in the Test Explorer.
- **Auto-refresh and tasks:** The tree refreshes when project Pascal sources or `nik.yaml` change (setting `nikrun.test.autoRefresh`). The `nik` task type supports `command: "test"` with optional `coverage` and `filter`, in the **Test** task group.

<NikDocMedia id="vscode-testing" />

### Continuous Run (Watch Mode)

Click the **eye icon** (*Start Continuous Run*) in the Test Explorer toolbar, or on a single unit, test case class, or test method. Tests then re-run in the background whenever you save (<NikOs win="Ctrl+S" linux="Ctrl+S" macos="Cmd+S" />).

- **Targeted feedback:** Scope Continuous Run to the unit or method you are editing, so saves recompile and verify in about a second, even in large projects.
- **Smooth background runs:** Rapid saves across several files are batched, runs never overlap, new test methods are picked up automatically, and modal error popups are suppressed for intermediate compile errors.
- **Live coverage:** Continuous Run works with both **Run Tests** and **Run with Coverage**, so coverage highlights stay current on every save.

<NikDocMedia id="vscode-continuous-run" />

### Code Coverage & Inline Execution Counts

Run all or selected tests with the **Run with Coverage** profile (toolbar button, gutter context menu, or the command **Nikrun: Run Tests with Coverage**) to see native Free Pascal code coverage:

- **Test Coverage view and Explorer bars:** Statement, branch, and declaration coverage per unit, in the Testing sidebar and the Explorer file tree.
- **Inline hit counts:** Toggle **Inline Coverage** in the editor toolbar to show execution counters (such as 1x or 16x) next to covered statements. Untested statements and branches are highlighted in red.
- **Per-test attribution:** Filter the **Test Coverage** tree by a single test case to see the exact lines and branches that test exercised.

<NikDocMedia id="vscode-coverage" />

## Building

- **Instant build:** <NikOs win="Ctrl+Shift+B" linux="Ctrl+Shift+B" macos="Cmd+Shift+B" /> builds immediately with the active profile, without a task picker. A custom default build task in `tasks.json` always takes precedence.
- **Task provider:** The `nik` task type supports `build` and `test`, with the options `profile`, `clean`, `coverage`, `manifest`, and `filter`. The problem matchers `nik-fpc` and `nik-manifest` are included.

See [Building](/docs/builds) for profiles and build options.

### Built-In MCP Server (VS Code Chat)

In workspaces with a `nik.yaml`, the extension registers Nikrun's built-in [MCP server](/docs/ai-agents#mcp-server-nik-mcp) with VS Code Chat automatically, so no `mcp.json` is needed. AI agents get access to project structure, the manifest schema, unit outlines, symbol definitions, and compiler checks for the active project and profile. You can turn this off with the setting `nikrun.mcp.enabled`. See [AI Agents](/docs/ai-agents).

## Managing Your Workspace

### Sidebar

When a workspace contains at least one `nik.yaml`, the **Nikrun** icon in the Activity Bar opens three views:

- **Projects:** All manifests found in subfolders and multi-root workspace folders, with project type (program, library, or package), the active project marker, profiles, entry file, and compiler status. Actions activate a project, switch profiles, build or clean-rebuild, and open `nik.yaml`.
- **Dependencies:** Direct, transitive, and test-scoped dependencies of the active project, with resolved versions or commits and cache status. Uncached or missing packages are flagged. Actions fetch packages, update all or single Git packages, open package directories, and reveal paths in the file explorer.
- **SDK:** Installed Compilers, one node each with its installed targets as children, with disk usage and update indicators. Actions install, update (one or all), and uninstall Compilers or single targets, and reveal paths in the file explorer.

<NikDocMedia id="vscode-sidebar" />

### Language Status, Profiles, and SDK

- **Language Status:** The extension uses the Language Status menu of VS Code, shown only while you edit Object Pascal files, `nik.yaml`, or `nik.lock`, instead of the global status bar.
- **Compiler status and updates:** Shows the resolved Free Pascal version, target, and Compiler build for the active profile. It offers one-click installation of a missing Compiler and notifies you about newer builds. Progress is cancellable and the workspace refreshes when it completes. See [SDK](/docs/sdks) for managing Compilers.
- **Profile switching:** Switch between `debug`, `release`, and custom profiles for code intelligence, builds, tests, and debugging together. Removed or invalid profiles are flagged instead of silently replaced. See [Building](/docs/builds) for profiles.

<NikDocMedia id="vscode-profiles" />

### Subfolder Projects and Multi-Root Workspaces

- **Automatic discovery:** Finds every `nik.yaml` or `nik.yml` in subfolders (for example `example/hello/nik.yaml`) and in multi-root workspace folders, skipping `.nik`, `.git`, and `node_modules`.
- **Active project follows the editor:** The active project for code intelligence, builds, tests, debugging, and Language Status changes with the open file. The workspace context reloads only when you cross a project boundary.
- **Manual switching:** With several manifests, pick a project through **Nikrun: Select Project** or the Language Status menu.

### Security and Diagnostics

- **Workspace Trust and safe CLI resolution:** The extension is disabled in untrusted workspaces. It resolves `nik` only from the `nikrun.cliPath` setting, from <NikOs win="%NIKRUN_HOME%\bin" unix="$NIKRUN_HOME/bin" /> (default `~/.nikrun/bin`), or from `PATH`, never from inside workspace folders.
- **Resilience and logging:** The background analyzer restarts automatically if it exits unexpectedly. A dedicated output channel and optional trace and log files (settings `nikrun.lsp.logFile`, `nikrun.dap.logFile`, `nikrun.trace.server`) help with troubleshooting.

## Next Steps

- [Testing](/docs/testing): the test unit convention, filters, and coverage export.
- [CI/CD](/docs/ci): run the same builds and tests in GitHub Actions.
- [AI Agents](/docs/ai-agents): the MCP server and other ways to connect AI agents.

## Reference

### Commands

Open the Command Palette (<NikOs win="Ctrl+Shift+P" linux="Ctrl+Shift+P" macos="Cmd+Shift+P" />):

| Command | Action |
| :--- | :--- |
| `Nikrun: Initialize Project (nik init)` | Scaffolds `nik.yaml` (`program`, `library`, or `package`) in the open workspace folder. |
| `Nikrun: Open nik.yaml` | Opens the active project's `nik.yaml` manifest. |
| `Nikrun: Select Project` | Switches the active Nikrun project when multiple manifests exist in the workspace. |
| `Nikrun: Select Active Profile` | Switches the active `nik.yaml` profile across code intelligence, builds, tests, and debugging. |
| `Nikrun: Install Free Pascal Compiler (nik sdk install)` | Installs a prebuilt Compiler into `~/.nikrun/sdk/compilers` with a cancellable progress notification. |
| `Nikrun: Update Installed Compilers (nik sdk update)` | Updates locally installed Compilers to the newest remote builds with a cancellable progress notification. |
| `Nikrun: Fetch Packages (nik pkg fetch)` | Downloads and verifies all `nik.yaml` dependencies and syncs `nik.lock` with a cancellable progress notification. |
| `Nikrun: Update Packages (nik pkg update)` | Upgrades locked dependencies in `nik.lock` to the newest compatible versions with a cancellable progress notification. |
| `Nikrun: Build Project (nik build)` | Compiles the active project using the active profile. |
| `Nikrun: Clean & Rebuild Project (nik build --clean)` | Cleans the profile's build cache and forces a full rebuild. |
| `Nikrun: Run Tests (nik test)` | Runs all discovered tests with the active profile. |
| `Nikrun: Run Tests with Coverage (nik test --coverage)` | Runs all discovered tests with statement, branch, and declaration coverage and opens the Test Coverage view. |
| `Nikrun: Clean & Run Tests (nik test --clean)` | Cleans the test build cache and runs all tests. |
| `Nikrun: Refresh Tests` | Re-discovers tests for the Test Explorer. |
| `Nikrun: Refresh Sidebar` | Refreshes the **Projects**, **Dependencies**, and **SDK** views in the Nikrun sidebar. |
| `Nikrun: Restart Language Server (nik lsp)` | Restarts the Nikrun Language Server. |
| `Nikrun: Show Language Server Output` | Opens the Nikrun Language Server output channel. |

### Settings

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
| `nikrun.inactiveRegions.opacity` | `0.5` | Opacity (`0.1` to `1`) applied to inactive conditional compilation blocks. |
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