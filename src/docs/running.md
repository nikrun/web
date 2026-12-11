# Running

`nik run` builds and starts a program in one step. It accepts the same **sources** as [`nik build`](/docs/builds): your project, a single Pascal file, or a web URL.

```bash
nik run                                  # Build the project in the current directory and start it
nik run -- --port 8080                   # Everything after `--` is passed to your program
nik run -p release                       # Run the 'release' profile build
nik run tools/gen.pas -- input.txt       # Run a single file, no nik.yaml needed
nik run https://github.com/owner/repo/blob/main/app.pas
```

`nik run` returns the exit code of your program. Build errors stop it before anything is started, and a `library` project cannot be run.

## Sources

| Source | What happens |
| :--- | :--- |
| *(none)* | Project in the current directory (`nik.yaml`). |
| `<dir>` or `<nik.yaml>` | Another project. Same as `--manifest`. |
| `<file.pas>` | Single file (`.pas`, `.pp`, `.lpr`, `.dpr`). `nik` writes a small `nik.yaml` into `~/.nikrun/cache/run/` that pins the **newest installed** Free Pascal SDK and adds the file's directory as unit path. Run `nik sdk install` first if no SDK is installed. |
| `<https://…>` | Git repository, or a file or directory inside one (see below). |

The same sources work with `nik build`. The difference is the output: `nik build <file or URL>` writes the binary to `./.nik/bin/<name>`, while `nik run` keeps it in the cache.

> [!NOTE]
> A single file is compiled on its own. It does not read a `nik.yaml` from its folder. To use a project's dependencies and settings, run the project instead.

## Web URLs

```bash
nik run https://github.com/owner/repo                       # Repository with a nik.yaml (default branch)
nik run https://github.com/owner/repo@v1.2.0                # Pinned to a tag, branch or commit
nik run https://github.com/owner/repo/blob/main/app.pas     # One file of a repository
nik run https://github.com/owner/repo/tree/main/tools/gen   # A directory with its own nik.yaml
```

Supported are GitHub (including `raw.githubusercontent.com` links), GitLab (`/-/blob/…`), and Codeberg/Gitea/Forgejo (`/src/branch/…`), plus any other Git host with a plain repository URL. Only `https://` is accepted.

`nik` uses the same engine as [`nik pkg`](/docs/packages) to fetch the code: Git Smart HTTP, forge archives with a `git` fallback, and a content hash of the whole tree. The repository is stored read-only in `~/.nikrun/cache/pkg/` and copied to `~/.nikrun/cache/run/` for building, so repeated runs of the same commit need no download.

You always get the **whole repository**, not only the file in the URL, so `uses` clauses that reach other units in the repository work. If the repository root contains a `nik.yaml`, it provides the toolchain, search paths and dependencies, and the URL selects the entry file. Without one, `nik` compiles the file with the newest installed SDK and the repository root and the file's folder as unit paths.

With `--offline` only an already cached commit can be used, given as `…repo@<commit>` or in the URL.

### Trust

> [!WARNING]
> `nik run <url>` compiles and runs code from the internet **natively, with your user permissions**. There is no sandbox. Only run sources you trust.

Unlike runtimes such as Deno, a native program cannot be restricted to a permission set, so `nik` asks you before it runs a source for the first time:

```text
 [!] https://github.com/owner/repo is not trusted yet.
  Ref     : main
  Commit  : 6800b774dd43f0282b74456e2080c68c7a596ec3
  Runs    : app.pas
  nik compiles and runs this code natively with your user permissions (no sandbox).
Trust and run it? [y/N]
```

- The exact content (tree hash) is remembered in `~/.nikrun/trust.json`. The same commit runs without a question from then on.
- If the repository changed (for example a new commit on `main`), you are asked again. Going back to a version you trusted before runs without a question.
- Pin a version with `…repo@<tag|commit>` for reproducible runs. A commit id never changes.
- Without a terminal (CI, pipes, or `CI=1`) there is no way to ask, so `nik run` stops with an error unless you pass `--trust`.

`nik build <url>` only compiles and does not ask.

## Programs that talk on stdout (`--quiet`)

By default `nik run` prints build progress (`==> Building …`, `[OK] Built …`) and fetch messages to **stdout** before it starts your program. That is fine in a terminal, but it breaks programs whose stdout carries a protocol, such as an MCP server speaking JSON-RPC over stdio, because the client would read the `nik` lines as protocol data.

Use `-q` / `--quiet` for those cases:

```bash
nik run --quiet                                          # your project, e.g. an MCP server
nik run --quiet --trust https://github.com/owner/mcp-server@v1.2.0
```

With `--quiet`:

- `nik` writes **nothing** to stdout. Stdout belongs to your program alone, and so does stdin.
- Compiler errors and warnings, build failures, SDK and package download messages, and the trust prompt go to **stderr**.
- The exit code works as before.

An MCP client configuration then looks like this (pinned and pre-approved, because no terminal is available to ask):

```json
{
  "command": "nik",
  "args": ["run", "--quiet", "--trust", "https://github.com/owner/mcp-server@v1.2.0"]
}
```

> [!TIP]
> The first run compiles the program, which can take a few seconds. Run `nik build` once in advance or use a pinned `@<tag|commit>`. Later runs reuse the cached build and start almost instantly.

## Flags

| Flag | Description |
| :--- | :--- |
| `-p`, `--profile <NAME>` | Profile from `nik.yaml` (default `debug`). |
| `--target <TRIPLET>` | Target platform triplet (`native`, `x86_64-win64`, `aarch64-win64`, `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, `aarch64-darwin`). Only executes binaries the host can run directly (native, `x86_64-win64` on Windows ARM64, or `x86_64-darwin` on Apple Silicon); fails fast otherwise and points to [`nik build --target`](/docs/cross-compiling). |
| `--sysroot <DIR>` | Override the Linux target sysroot directory (or set `NIKRUN_SYSROOT`). |
| `-m`, `--manifest <PATH>` | Path to `nik.yaml` or a project directory. Cannot be combined with a SOURCE. |
| `--trust` | Run an untrusted URL source without asking, and remember it. Meant for CI and scripts. |
| `-q`, `--quiet` | Keep stdout free of `nik` messages (see above). |
| `--clean`, `--build-version`, `--locked`, `--offline`, `-v` | Same as [`nik build`](/docs/builds). `-v` details are not printed together with `--quiet`. |

Arguments for your program go after `--`.
