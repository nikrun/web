# Running

After this guide you can build and start a program in one step, whether it is your project, a single Pascal file, or code from a web URL.

```bash
nik run                                  # Build the project in the current folder and start it
nik run -- --port 8080                   # Everything after -- is passed to your program
nik run -p release                       # Run the release profile build
nik run tools/gen.pas -- input.txt       # Run a single file, no nik.yaml needed
nik run https://github.com/owner/repo/blob/main/app.pas
```

`nik run` returns the exit code of your program. Build errors stop it before anything starts, and a project of type library cannot be run.

## What You Can Run

`nik run` accepts the same sources as [`nik build`](./builds):

| Source | What happens |
| :--- | :--- |
| *(none)* | Runs the project in the current folder. |
| A folder or a `nik.yaml` | Runs another project. Same as `--manifest`. |
| A Pascal file (`.pas`, `.pp`, `.lpr`, `.dpr`) | Compiles the file on its own with the newest installed Compiler and runs it. The file's folder is added as unit path. Run `nik sdk install` first if no Compiler is installed. |
| An `https://` URL | Runs a Git repository, or a file or folder inside one (see below). |

`nik build <file or URL>` writes the binary to `.nik/bin/`, while `nik run` keeps it in a cache and starts it.

> [!NOTE]
> A single file does not read a `nik.yaml` from its folder. To use the dependencies and settings of a project, run the project instead.

## Running Code from a URL

```bash
nik run https://github.com/owner/repo                       # Repository with a nik.yaml (default branch)
nik run https://github.com/owner/repo@v1.2.0                # Pinned to a tag, branch or commit
nik run https://github.com/owner/repo/blob/main/app.pas     # One file of a repository
nik run https://github.com/owner/repo/tree/main/tools/gen   # A folder with its own nik.yaml
```

URLs of single files and folders work for the [known Git hosts](/docs/packages#git-hosts): GitHub (including `raw.githubusercontent.com` links), GitLab, and Codeberg/Gitea/Forgejo, each with its own URL form. Any other Git host works with a plain repository URL. Only `https://` is accepted.

`nik` downloads the same way as for [Packages](./packages) and stores the repository read-only, so running the same commit again needs no download. With `--offline`, only a commit that is already cached can be used. Give it as `…repo@<commit>` or in the URL.

You always get the whole repository, not only the file in the URL, so `uses` clauses that reach other units of the repository work. If the repository root has a `nik.yaml`, it provides the compiler, search paths, and dependencies, and the URL selects the entry file. Without one, `nik` compiles the file with the newest installed Compiler and uses the repository root and the file's folder as unit paths.

### Trust

> [!WARNING]
> `nik run <url>` compiles and runs code from the internet **natively, with your user permissions**. There is no sandbox. Only run sources you trust.

A native program cannot be restricted to a permission set, so `nik` asks before it runs a source for the first time:

```text
 [!] https://github.com/owner/repo is not trusted yet.
  Ref     : main
  Commit  : 6800b774dd43f0282b74456e2080c68c7a596ec3
  Runs    : app.pas
  nik compiles and runs this code natively with your user permissions (no sandbox).
Trust and run it? [y/N]
```

- `nik` remembers the exact content in `~/.nikrun/trust.json`. The same commit runs without a question from then on.
- If the repository changed, for example with a new commit on `main`, you are asked again. Going back to a version you trusted before runs without a question.
- Pin a version with `…repo@<tag|commit>` for reproducible runs. A commit never changes.
- Without a terminal (CI, pipes, or `CI=1`), `nik run` stops with an error unless you pass `--trust`.

`nik build <url>` only compiles and does not ask.

## Programs That Talk on stdout {#programs-that-talk-on-stdout-quiet}

By default, `nik run` prints build progress and download messages to stdout before it starts your program. In a terminal that is fine. It breaks programs whose stdout carries a protocol, such as an MCP server speaking JSON-RPC over stdio, because the client would read the `nik` lines as protocol data.

Use `-q` or `--quiet` for those programs:

```bash
nik run --quiet                                          # Your project, e.g. an MCP server
nik run --quiet --trust https://github.com/owner/mcp-server@v1.2.0
```

With `--quiet`:

- `nik` writes nothing to stdout. Stdout and stdin belong to your program alone.
- Compiler errors and warnings, build failures, SDK and package download messages, and the trust prompt go to stderr.
- The exit code works as before.

An MCP client configuration then looks like this. It is pinned and pre-approved, because no terminal is available to ask:

```json
{
  "command": "nik",
  "args": ["run", "--quiet", "--trust", "https://github.com/owner/mcp-server@v1.2.0"]
}
```

> [!TIP]
> The first run compiles the program, which can take a few seconds. Run `nik build` once in advance or use a pinned `@<tag|commit>`. Later runs reuse the build and start almost instantly.

## Flags

Arguments for your program go after `--`.

| Flag | Description |
| :--- | :--- |
| `-p`, `--profile <NAME>` | Profile from `nik.yaml` (default `debug`). |
| `--target <TRIPLET>` | Target: `native`, `x86_64-win64`, `aarch64-win64`, `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, or `aarch64-darwin`. Only runs binaries the host can execute directly (native, `x86_64-win64` on Windows ARM64, or `x86_64-darwin` on Apple Silicon). Otherwise it fails at once and points to [Cross-Compiling](./cross-compiling). |
| `--sysroot <DIR>` | Override the Linux target sysroot folder (or set `NIKRUN_SYSROOT`). |
| `-m`, `--manifest <PATH>` | Path to `nik.yaml` or a project folder. Cannot be combined with a source. |
| `--trust` | Run an untrusted URL source without asking, and remember it. Meant for CI and scripts. |
| `-q`, `--quiet` | Keep stdout free of `nik` messages (see above). |
| `--clean`, `--build-version`, `--locked`, `--offline`, `-v` | Same as for [`nik build`](./builds). `-v` details are not printed together with `--quiet`. |

## Next Steps

- [Testing](./testing): run your unit tests with `nik test`.
- [Cross-Compiling](./cross-compiling): build for other operating systems and CPUs.
- [Building](./builds): profiles, output, and the build cache.
