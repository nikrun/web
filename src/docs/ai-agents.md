# AI Agents

This page shows how to set up an AI coding agent for a Nikrun project and what the agent can use. Nikrun gives agents three things: documentation in Markdown, an Agent Skill with Nikrun conventions, and a built-in MCP server (`nik mcp`). All inspection, build, and test commands also print structured JSON.

## LLM-Ready Documentation

Nikrun publishes Markdown endpoints on [nikrun.dev](https://nikrun.dev), so agents and documentation indexers can read current documentation without scraping HTML:

- **`https://nikrun.dev/llms.txt`** is a curated index of every documentation page with short summaries, following the [llmstxt.org](https://llmstxt.org) convention.
- **`https://nikrun.dev/llms-full.txt`** is the complete documentation in a single Markdown document.
- **`https://nikrun.dev/docs/<page>.md`** serves each documentation page as clean Markdown without HTML, for example `https://nikrun.dev/docs/reference/manifest.md` or `https://nikrun.dev/docs/reference/cli.md`.

## Official Agent Skill

The official [Nikrun Agent Skill](https://github.com/nikrun/skills) teaches coding agents the Nikrun conventions, even offline: use `--json`, declare dependencies in `nik.yaml`, never call `fpc` directly, and ground answers in the Free Pascal RTL sources. Install it with:

```bash
npx skills add nikrun/skills
```

You can also copy the [skills/nikrun](https://github.com/nikrun/skills/tree/main/skills/nikrun) folder into the skills directory of your agent or repository, for example `.agents/skills/nikrun/` or `.claude/skills/nikrun/`.

## MCP Server (`nik mcp`)

`nik mcp` runs Nikrun's built-in Model Context Protocol (MCP) server. It speaks JSON-RPC 2.0 as newline-delimited JSON (NDJSON) on standard input and output, or on a loopback TCP socket. The server registers as `nik` and offers six read-only tools. They inspect the Project Manifest, look up Free Pascal units and symbols, and run a fast compiler check. They never link a binary.

### Client Configuration

> [!TIP]
> In VS Code, the [Nikrun extension](/docs/vscode#built-in-mcp-server-vs-code-chat) registers the server with VS Code Chat automatically in every Nikrun project. You do not need an `mcp.json` file.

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

Add flags to `args` to change the defaults:

- `--manifest <path>` pins a default Project Manifest.
- `--profile <name>` pins a default Profile.
- `--socket <port>` listens on `127.0.0.1:<port>` for a single client instead of using standard input and output.
- `--log-file <path>` records JSON-RPC trace logs.

See the [CLI reference](/docs/reference/cli#mcp) for all flags.

### Available Tools

Parameters marked with `?` are optional.

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| `project_overview` | `manifest?`, `profile?` | Shows the resolved Project Manifest: project type, available Profiles, entry point, target and host, and whether the pinned Compiler is installed. |
| `manifest_schema` | `section?` | Returns the `nik.yaml` keys, value types, defaults, enum values, and compiler flags without reading project files. Sections: `root`, `artifact`, `toolchain`, `build`, `warnings`, `dependencies`, `test`, `targets`, `profiles`, `overlay`, `windows`, `windows.info`, `windows.manifest`. |
| `inspect_outline` | `file`, `manifest?`, `profile?`, `test_context?`, `interface_only?` | Parses a Free Pascal file (`.pas`, `.pp`, `.lpr`) and returns its module kind and name, the `uses` clauses of the interface and implementation sections, and the symbols as a hierarchy with 1-based ranges. |
| `inspect_unit` | `unit`, `manifest?`, `profile?`, `test_context?`, `include_source?`, `include_outline?` | Finds a unit in the project, its dependencies, or the Compiler's standard units (`rtl`, `packages`). Returns its file, `uses` list, interface bounds, optionally the verbatim interface source (`include_source`), and the interface symbols (`include_outline`, default `true`). |
| `lookup_symbol` | `query`, `unit?`, `scope?`, `exact?`, `all_sections?`, `limit?`, `manifest?`, `profile?`, `test_context?` | Searches Free Pascal declarations by name or as `Unit.Symbol`. `scope` is `project`, `deps`, `sdk`, or `all`. Returns the declaration file and line, the Pascal signature, and the PasDoc documentation. `limit` ranges from 1 to 200 (default 25). |
| `check_project` | `file?`, `manifest?`, `profile?`, `test_context?`, `clean?` | Runs a fast syntax and type check (`-Cn`, no executable linked) for one file or for the whole project or package test target. Returns compiler diagnostics (`diagnostics`, counts, `linesCompiled`, `durationMs`). It uses the isolated language server cache and needs the pinned Compiler to be installed. |

::: info Read-only boundary
`nik mcp` never downloads SDK components or packages, edits `nik.lock`, links executables, or runs tests. To do any of that, run `nik build --json`, `nik pkg fetch --json`, or `nik test --json`.
:::

## Headless Behavior

When `stdout` is redirected (a pipe or an agent subprocess), `CI` is set, or `NO_COLOR` is non-empty, `nik` automatically:

- Turns off progress spinners and ANSI colors.
- Never waits for interactive prompts. For example, `nik run <url>` fails without a terminal unless you pass `--trust`.
- Writes compiled units to `.nik/cache/<sdkId>/<profile>/<slot>`, so parallel Git worktrees and concurrent agents never collide.
- Prints compact single-line JSON to keep token use low. In an interactive terminal the JSON is indented by 2 spaces. Preflight and argument errors appear as JSON on `stdout`, and `stderr` stays empty.

## Recommended Agent Workflow

If the MCP server is connected, call its tools directly. Otherwise use the matching `nik inspect ... --json` commands.

1. **Inspect the project and the manifest reference.** Call `project_overview` and `manifest_schema`, or run `nik inspect manifest --json` and `nik help manifest [<section>] --json`. You get the project type, entry point, compiler version, target, whether the pinned Compiler is installed, and the exact `nik.yaml` keys, defaults, and enum values. None of these steps change anything.
2. **Check and build with `nik`, never with `fpc`.** Call `check_project` while editing for a fast type check. Run `nik build --json` to produce binaries. It installs the pinned Compiler and any SDK components, applies `nik.yaml` overlays, and returns structured diagnostics.
3. **Discover tests, then run the ones you need.** Run `nik test --list --json` to see the test IDs (`<unit>.<Class>.<Method>`), then `nik test "<filter>" --json`.
4. **Manage dependencies in `nik.yaml`.** `nik` has no `add` or `remove` command. Edit `dependencies:` directly, using `./` or `../` paths or `https://...@<semver|commit>` URLs, then run `nik pkg fetch --json` or `nik build --json`.
5. **Look up Free Pascal APIs instead of guessing.** Do not assume Delphi APIs for Free Pascal 3.2.2 to 3.3.1, and do not read whole implementation files to find a signature. Use `inspect_outline` (or `nik inspect outline <file> --interface-only --json`), `inspect_unit` (or `nik inspect unit <Unit> --no-source --outline --json`), and `lookup_symbol` (or `nik inspect symbol <Query> --unit <Unit> --json`, or `--scope sdk --exact --json`). They return exact signatures and PasDoc comments from the project, its dependencies, and the pinned Compiler.

### AGENTS.md Snippet

Add this block to the `AGENTS.md` of your repository so coding agents follow the Nikrun conventions:

```markdown
## Build and Test (Nikrun)
This Free Pascal & Object Pascal project is managed with the `nik` CLI (`nik.yaml` / `nik.lock`).
- If the `nik` MCP server (`nik mcp`) is connected, prefer `project_overview`, `manifest_schema`, `inspect_outline`, `inspect_unit`, `lookup_symbol`, and `check_project`.
- Inspect project & manifest reference (no build/download): `nik inspect manifest --json` and `nik help manifest --json`
- Inspect code & Free Pascal APIs: `nik inspect outline <file> --interface-only --json`, `nik inspect unit <Unit> --json`, `nik inspect symbol <Query> --scope sdk --json`
- Build: `nik build --json` (release: `nik build -p release --json`)
- List and run tests: `nik test --list --json` and `nik test --json`
- Never invoke `fpc` or `lazbuild` directly; edit `dependencies` in `nik.yaml` and run `nik pkg fetch --json`.
- Documentation index for LLMs: https://nikrun.dev/llms.txt
```

## Next Steps

- [CLI Reference](/docs/reference/cli): all commands, flags, and JSON schemas.
- [VS Code](/docs/vscode): the extension that registers the MCP server for you.
- [Testing](/docs/testing): write and run tests that agents can target.

## Reference

### JSON Output

Every inspection, build, and test command accepts `--json` and prints deterministic JSON to `stdout`:

- `nik inspect manifest --json`, `nik inspect manifest --recursive --json`, `nik inspect outline <file> --json`, `nik inspect unit <unit> --json`, `nik inspect symbol <query> --json`. These read the project and the code without compiling or downloading anything.
- `nik help manifest [<section>] --json` prints the `nik.yaml` keys, defaults, enum values, and compiler flags. `nik export manifest-schema` exports a Draft-07 JSON Schema.
- `nik build --json`
- `nik test --json`, `nik test --list --json`, `nik test --json-stream`
- `nik clean --json`, `nik clean --stale --dry-run --json`
- `nik init --json`
- `nik sdk list --json`, `nik sdk info <ver> --json`, `nik sdk install [<ver>] --json` or `--json-stream`, `nik sdk update --json` or `--json-stream`
- `nik pkg fetch --json` or `--json-stream`, `nik pkg update --json` or `--json-stream`, `nik pkg list --json`, `nik pkg info <url> --json`
- `nik self version --json`

Examples for the inspect commands:

```bash
nik inspect manifest --json                               # Resolved project type, profiles, Compiler, and entry point
nik inspect manifest --recursive --json                   # Find and inspect all manifests in a tree
nik help manifest build --json                            # Exact nik.yaml keys, defaults, and enums
nik export manifest-schema                                # Draft-07 JSON Schema for nik.yaml
nik inspect outline src/app.pas --interface-only --json   # Symbols and uses clauses without implementation code
nik inspect unit fpjson --no-source --outline --json      # Find a unit (project, dependencies, SDK) and parse its interface
nik inspect symbol TJSONObject.FindPath --unit fpjson --json
nik inspect symbol FormatDateTime --scope sdk --exact --json
```

See the [CLI reference](/docs/reference/cli#inspect) for flags and JSON schemas.

### Build JSON Output

`nik build --json` turns the raw Free Pascal compiler and linker output into structured diagnostics with file path, line, column, numeric message code, and severity (`fatal`, `error`, `warning`, `note`, `hint`). When a build fails, the JSON also contains `compilerOutput` with the raw output:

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

`nik test --json` prints one report with the build result, a summary, memory leaks, optional coverage, and the status of every test. For a failed test it includes the message, expected and actual values, file, line, and a stack trace, so an agent can go straight to the failing assertion. `nik test --json-stream` prints one JSON object per line while the tests run, which suits progress display and early abort. `nik test --list --json` lists the tests without compiling. Exit codes are `0` (all passed), `1` (a test failed or leaked memory), the compiler's exit code (build failure), and `2` (usage error).

See the [CLI reference](/docs/reference/cli#test) for the complete schemas and [Testing](/docs/testing) for writing tests.

### Live Progress Streaming

The long-running commands `nik sdk install`, `nik sdk update`, `nik pkg fetch`, and `nik pkg update` accept `--json-stream`. They print NDJSON events (`step`, `progress`, `log`, `done`, `error`) on `stdout`, flushed line by line. `--json` prints a single summary object at the end. Combining `--json` with `--json-stream` fails with exit code `2`.

See the [NDJSON Progress Stream reference](/docs/reference/cli#ndjson-progress-stream-json-stream) for event schemas and phase values.
