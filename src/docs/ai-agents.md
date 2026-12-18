# AI Agents

`nik` is built for both interactive terminals and AI coding agents, pairing a built-in MCP server (`nik mcp`) and structured `--json` output with LLM-ready documentation.

## LLM-Ready Documentation

Nikrun publishes machine-readable Markdown endpoints on [nikrun.dev](https://nikrun.dev) so AI agents and doc indexers can read current documentation without scraping HTML:

- **`https://nikrun.dev/llms.txt`** — Curated Markdown index of every documentation page with concise summaries (following the [llmstxt.org](https://llmstxt.org) convention).
- **`https://nikrun.dev/llms-full.txt`** — The complete Nikrun documentation concatenated into a single clean Markdown document.
- **Per-page Markdown (`https://nikrun.dev/docs/<page>.md`)** — Every documentation page is served as clean Markdown without HTML chrome (for example, `https://nikrun.dev/docs/reference/manifest.md` or `https://nikrun.dev/docs/reference/cli.md`).

## Official Agent Skill

Install the official Nikrun Agent Skill ([`nikrun/skills`](https://github.com/nikrun/skills)) so coding agents immediately follow Nikrun conventions (`--json`, declarative `nik.yaml` dependencies, no direct `fpc` calls, and Free Pascal RTL grounding) even offline:

```bash
npx skills add nikrun/skills
```

You can also copy [`skills/nikrun/`](https://github.com/nikrun/skills/tree/main/skills/nikrun) manually into your agent or repository skills directory (for example `.agents/skills/nikrun/` or `.claude/skills/nikrun/`).

## MCP Server (`nik mcp`)

`nik mcp` runs Nikrun's built-in Model Context Protocol (MCP) JSON-RPC 2.0 server over newline-delimited JSON-RPC (NDJSON) on `stdio` (default) or a loopback TCP socket (`--socket <port>`). It registers as server `nik` and exposes six read-only (`readOnlyHint: true`) tools for manifest/schema inspection, Free Pascal AST/SDK unit and symbol lookup, and fast `-Cn` compiler checks—without linking binaries or shelling out to build artifacts.

### Client Configuration

> [!TIP]
> In Visual Studio Code, the official [**Nikrun for VS Code**](/docs/vscode#built-in-mcp-server-vs-code-chat) (`nikrun.nikrun`) extension registers `nik mcp` automatically with VS Code Chat in Nikrun workspaces (`nikrun.mcp.enabled`)—no manual `mcp.json` configuration needed.

::: code-group

```bash [Claude Code]
claude mcp add nik -- nik mcp
```

```json [mcp.json]
{
  "mcpServers": {
    "nik": {
      "command": "nik",
      "args": ["mcp"]
    }
  }
}
```

```json [VS Code]
{
  "servers": {
    "nik": {
      "type": "stdio",
      "command": "nik",
      "args": ["mcp"]
    }
  }
}
```

:::

Pass `--manifest <path>` or `--profile <name>` in `args` when you want to pin a default project manifest or build profile, `--socket <port>` to listen on `127.0.0.1:<port>` for a single client, or `--log-file <path>` to record JSON-RPC trace logs. See the [CLI reference](/docs/reference/cli#mcp) for all flags.

### Available Tools

| Tool | Key Parameters | Description |
| :--- | :--- | :--- |
| `project_overview` | `manifest?`, `profile?` | Inspect resolved `nik.yaml` metadata, artifact kind, available profiles, entry point, target/host triplets, and installed Free Pascal Compiler status. |
| `manifest_schema` | `section?` | Return `nik.yaml` schema keys, value types, defaults, enum values, and FPC flags without reading project files (`root`, `artifact`, `toolchain`, `build`, `warnings`, `dependencies`, `test`, `targets`, `profiles`, `overlay`, `windows`, `windows.info`, `windows.manifest`). |
| `inspect_outline` | `file`, `manifest?`, `profile?`, `test_context?`, `interface_only?` | Parse a Free Pascal file (`.pas`, `.pp`, `.lpr`) and return its module kind/name, `interface`/`implementation` `uses` clauses, and hierarchical symbols with 1-based ranges. |
| `inspect_unit` | `unit`, `manifest?`, `profile?`, `test_context?`, `include_source?`, `include_outline?` | Resolve a Free Pascal unit across the project, dependencies, or installed Free Pascal Compiler (`rtl`/`packages`) and return its file, `uses` list, interface bounds, optional verbatim `interface` source (`include_source`), and parsed interface symbol outline (`include_outline`, default `true`). |
| `lookup_symbol` | `query`, `unit?`, `scope?`, `exact?`, `all_sections?`, `limit?`, `manifest?`, `profile?`, `test_context?` | Search Free Pascal declarations (`query` or `Unit.Symbol`) across `project`, `deps`, `sdk`, or `all`, returning declaration file/line, Pascal signature, and PasDoc documentation (`limit` `1`–`200`, default `25`). |
| `check_project` | `file?`, `manifest?`, `profile?`, `test_context?`, `clean?` | Run a fast syntax and type check (`-Cn`, no executable linked) for a specific Pascal file or the whole project/package test target and return structured compiler diagnostics (`diagnostics`, counts, `linesCompiled`, `durationMs`). Uses the isolated LSP check cache and requires the pinned Compiler to be installed. |

::: info Read-only & check-only boundary
`nik mcp` never downloads SDK components or packages, edits `nik.lock`, links executables, or runs test suites. Keep using `nik build --json`, `nik pkg fetch --json`, and `nik test --json` to fetch dependencies, produce build artifacts, or run tests.
:::

## Headless & Isolation Guarantees

When `stdout` is redirected (pipes or agent subprocesses), `CI` is set, or `NO_COLOR` is non-empty, `nik` automatically:

- Disables cursor-rewriting progress spinners and ANSI color escapes.
- Never blocks on interactive prompts (`nik run <url>` fails closed without a TTY unless `--trust` is passed).
- Isolates compiled unit outputs in `.nik/cache/<sdkId>/<profile>/<slot>` so parallel Git worktrees and concurrent coding agents never collide.
- Emits **compact single-line JSON** on redirected `stdout` for minimal token overhead (while formatting 2-space indented JSON in interactive terminals), and emits preflight/argument errors as JSON on `stdout` with an empty `stderr`.

## JSON Output (`--json`)

Every inspection, build, and test command supports `--json`, emitting deterministic JSON to `stdout`:

- `nik inspect manifest --json`, `nik inspect manifest --recursive --json`, `nik inspect outline <file> --json`, `nik inspect unit <unit> --json`, `nik inspect symbol <query> --json` *(read-only project and AST/SDK code inspection without compiling or downloading)*
- `nik help manifest [<section>] --json` *(built-in `nik.yaml` key, default, enum, and compiler-flag reference; Draft-07 JSON Schema export: `nik export manifest-schema`)*
- `nik build --json`
- `nik test --json`, `nik test --list --json`, `nik test --json-stream`
- `nik clean --json`, `nik clean --stale --dry-run --json`
- `nik init --json`
- `nik sdk list --json`, `nik sdk info <ver> --json`, `nik sdk install [<ver>] --json` / `--json-stream`, `nik sdk update --json` / `--json-stream`
- `nik pkg fetch --json` / `--json-stream`, `nik pkg update --json` / `--json-stream`, `nik pkg list --json`, `nik pkg info <url> --json`
- `nik self version --json`

### Read-Only Code & Project Inspection (`nik inspect` & `nik help manifest`)

`nik inspect` exposes `nik`'s manifest resolver and `nik lsp` AST/SDK code intelligence directly as stateless one-shot CLI commands—no compilation, no `nik.lock` edits, and no SDK downloads:

```bash
nik inspect manifest --json                               # Resolved kind, profiles, SDK & entry
nik inspect manifest --recursive --json                   # Discover & inspect all manifests in a tree
nik help manifest build --json                            # Exact nik.yaml schema keys, defaults & enums
nik export manifest-schema                                # Export Draft-07 JSON Schema for nik.yaml
nik inspect outline src/app.pas --interface-only --json   # Hierarchical symbols & uses without implementation noise
nik inspect unit fpjson --no-source --outline --json      # Resolve unit (project -> deps -> SDK) & parse interface
nik inspect symbol TJSONObject.FindPath --unit fpjson --json
nik inspect symbol FormatDateTime --scope sdk --exact --json
```

See the [CLI reference](/docs/reference/cli#inspect) for flags and JSON schemas.

### `nik build` Schema

`nik build --json` parses raw Free Pascal (`ppc* -vq`) and linker output into structured diagnostics with exact file paths, line numbers, columns, numeric FPC message codes, and severities (`fatal`, `error`, `warning`, `note`, `hint`). When a build fails, the JSON object also includes `compilerOutput` containing the raw compiler/linker output:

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
    "installPath": "/home/runner/.nikrun/sdk/compilers/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux",
    "sdkInstalled": false,
    "compilerBinary": "/home/runner/.nikrun/sdk/compilers/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux/bin/x86_64-linux/ppcx64",
    "fpcCfg": "/home/runner/.nikrun/sdk/compilers/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux/bin/x86_64-linux/fpc.cfg"
  },
  "output": {
    "binaryPath": "/work/my-app/.nik/bin/my-app",
    "cacheDir": "/work/my-app/.nik/cache/nikrun-fpc-sdk-3.2.4-66940ee6-x86_64-linux/debug/cli-build/units",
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

### Testing JSON Output

`nik test` auto-discovers fpcunit test units, builds a runner with the project's pinned Free Pascal Compiler, and runs it. Exit code `0` means all tests passed; `1` means a test failed or leaked memory; a compiler exit code signals a build failure; `2` is a usage error.

```bash
nik test --locked --json                       # One structured report on stdout
nik test --locked --coverage --json            # Include statement, branch, declaration & per-test coverage
nik test --list --json                         # Discover tests without compiling (no Compiler needed)
nik test --json-stream                         # NDJSON events while tests run
nik test --json nik.pkg.semver.test            # Run a single unit, class, or test id
```

- **`--json`** returns `success`, `exitCode`, `build.diagnostics` (compiler errors on build failure), `build.compilerOutput` (raw compiler/linker output on build failure), `summary` (`total`, `passed`, `failed`, `errors`, `ignored`), `leaks.unfreedBlocks`, optional `coverage`, and per-test `status` with `failure.message`, `failure.expected`/`failure.actual`, `failure.file`, `failure.line`, and symbolized `failure.stackTrace`, so agents can jump straight to the failing assertion.
- **`--json-stream`** emits one JSON object per line (`build` — including `compilerOutput` when the build fails — `start`, `output`, `pass`, `fail`, `ignore`, `summary`), ideal for progress display and early abort.
- Preflight errors (for example, a missing manifest) are emitted as JSON on `stdout` with an empty `stderr`.

See the [CLI reference](/docs/reference/cli#test) for complete schemas and [Testing](/docs/testing) for writing tests.

### Live Progress Streaming (`--json-stream`)

Long-running toolchain and package commands (`nik sdk install`, `nik sdk update`, `nik pkg fetch`, and `nik pkg update`) accept `--json-stream` to emit immediately flushed NDJSON events (`step`, `progress`, `log`, `done`, `error`) on `stdout` without unformatted text output. `--json` stays a single final JSON summary object, and combining `--json` with `--json-stream` fails with exit code `2`.

See the [NDJSON Progress Stream reference](/docs/reference/cli#ndjson-progress-stream-json-stream) for event schemas and phase values.

## Recommended Agent Workflow

When the `nik` MCP server (`nik mcp`) is configured, call its tools (`project_overview`, `manifest_schema`, `inspect_outline`, `inspect_unit`, `lookup_symbol`, and `check_project`) directly instead of shelling out to `nik inspect`; fall back to the equivalent `nik inspect ... --json` commands when MCP is not connected.

1. **Inspect the project & manifest reference without side effects:** Call `project_overview` / `manifest_schema` (or run `nik inspect manifest --json` / `nik help manifest [<section>] --json`) to read the resolved `kind`, `entryPath`, `fpcVersion`, `targetTriplet`, whether the pinned Compiler is installed, and exact `nik.yaml` keys, defaults, or enum values.
2. **Fast check or build with `nik`, never raw `fpc`:** Call `check_project` during edits for fast `-Cn` type checking, and run `nik build --json` when producing binaries so `nik` provisions the exact pinned Compiler (and any cross-compilation SDK components), applies `nik.yaml` overlays, and returns structured diagnostics.
3. **Discover and run targeted tests:** Run `nik test --list --json` first to inspect available `<unit>.<Class>.<Method>` IDs, then run filtered suites with `nik test "<filter>" --json`.
4. **Manage packages declaratively:** `nik` has no `add`/`remove` subcommands. Edit `dependencies:` in `nik.yaml` directly (using `./`/`../` paths or `https://...@<semver|commit>` URLs), then run `nik pkg fetch --json` or `nik build --json`.
5. **Ground Free Pascal APIs with MCP or `nik inspect`:** Avoid guessing Delphi APIs for Free Pascal `3.2.2`–`3.3.1` or reading entire implementation files just to find a signature. Use `inspect_outline` (`nik inspect outline <file> --interface-only --json`), `inspect_unit` (`nik inspect unit <Unit> --no-source --outline --json`), and `lookup_symbol` (`nik inspect symbol <Query> --unit <Unit> --json` / `--scope sdk --exact --json`) to retrieve exact signatures and PasDoc comments from the project, dependencies, and pinned Compiler (`source/rtl` and `source/packages`).

### Project `AGENTS.md` Snippet

Drop this compact block into a repository's `AGENTS.md` so coding agents immediately follow Nikrun conventions:

```markdown
## Build & Test (Nikrun)
This Free Pascal & Object Pascal project is managed with the `nik` CLI (`nik.yaml` / `nik.lock`).
- If the `nik` MCP server (`nik mcp`) is connected, prefer `project_overview`, `manifest_schema`, `inspect_outline`, `inspect_unit`, `lookup_symbol`, and `check_project`.
- Inspect project & manifest reference (no build/download): `nik inspect manifest --json` and `nik help manifest --json`
- Inspect code & Free Pascal APIs: `nik inspect outline <file> --interface-only --json`, `nik inspect unit <Unit> --json`, `nik inspect symbol <Query> --scope sdk --json`
- Build: `nik build --json` (release: `nik build -p release --json`)
- List and run tests: `nik test --list --json` and `nik test --json`
- Never invoke `fpc` or `lazbuild` directly; edit `dependencies` in `nik.yaml` and run `nik pkg fetch --json`.
- Documentation index for LLMs: https://nikrun.dev/llms.txt
```
