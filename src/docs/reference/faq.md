# FAQ & Licensing

## Licensing

### Can I build commercial or proprietary software?

**No.** Compiling, analyzing, or scaffolding your code with `nik`, `nik lsp`, the Nikrun VS Code extension, and Nikrun's portable Free Pascal SDK imposes **zero Nikrun licensing obligations** on your source code or compiled binaries. You can distribute your software under any open-source, commercial, or closed-source proprietary license.

### Component Overview

| Component | License | Impact on Your Project |
| :--- | :--- | :--- |
| **`nik` CLI & VS Code Extension** | `GPL-3.0-or-later` | Standalone developer tools invoked externally; their license does not apply to projects you build. |
| **Lazarus CodeTools (embedded in `nik lsp`)** | `GPL-2.0-or-later` / Modified LGPL | Linked into the `nik` binary for AST analysis and code navigation; never linked into your project. |
| **Free Pascal Compiler (`ppc*`)** | `GPL-2.0-or-later` | Compiler output is unrestricted; only modifications to the compiler itself fall under GPL. |
| **Free Pascal RTL & Standard Packages** | Modified LGPL (`COPYING.FPC`) | Includes an explicit **static-linking exception** permitting commercial and closed-source executables and libraries. |
| **Bundled Platform Binutils** | `GPL-3.0` / `Apache-2.0 WITH LLVM-exception` | Build-time assemblers/linkers (`ld`, `windres`, `clang`/`llvm-ar`); no license impact on linked binaries. |

---

## Architecture & Internals

### How does `nik lsp` analyze Object Pascal code under the hood?

`nik lsp` combines two engines configured directly from `nik.yaml` and `component.json`:

1. **Real compiler checks (`ppc* -Cn`):** Runs the project's exact Free Pascal compiler backend asynchronously against isolated unsaved-buffer overlays to produce 100% accurate compiler errors, warnings, notes, and hints.
2. **Embedded Lazarus CodeTools & AST analyzers:** Statically embeds Lazarus `CodeTools` (driven by the active profile's `defines`, `mode`, `modeSwitches`, `unitPaths`, `includePaths`, and bundled Compiler `source/rtl` & `source/packages` trees) to power AST indexing, `Document Symbols`, `Workspace Symbols`, `Go to Definition`, `Go to Declaration`, formatted `Hover` signatures (including Free Pascal compiler directives), `Signature Help`, `Completion`, AST-backed `Semantic Tokens` and `Diagnostic Tags` (`deprecated` / unused), inactive conditional compilation regions, and `Inlay Hints`.

---

## Troubleshooting

### `nik` is not recognized after installation

Open a **new** terminal window so your updated user `PATH` (`~/.nikrun/bin`) takes effect. On Linux/macOS with custom shell setups, verify `~/.nikrun/bin` is in `echo $PATH`.

### Project requires FPC `<version>`, which is not installed

Nikrun never falls back silently to a different Free Pascal version than the one pinned in `nik.yaml`.

`nik build` automatically downloads and SHA-256-verifies missing SDK components unless `--offline` is passed. However, `nik lsp` (and `nik build --offline`) never triggers background network downloads on its own—so if you open a project in an editor before building it, install the requested Compiler via the VS Code Language Status menu, run `nik build`, or install it explicitly:

```bash
nik sdk install 3.2.4
```

### Linker errors on Linux (`cannot find -lc` or `crti.o`)

Free Pascal links native binaries against the host C library startup files on Linux when calling C libraries (such as `pthread` or `dl`). Ensure standard system binutils and C development headers are installed (`build-essential` on Debian/Ubuntu, `gcc` / `glibc-devel` on Fedora/RHEL, `base-devel` on Arch).

### Linker or SDK sysroot errors after a macOS / Xcode update

Each Nikrun Compiler records the macOS SDK sysroot (`-XR`) inside its generated `fpc.cfg` at installation time. After upgrading Xcode or Command Line Tools (`xcode-select --install`), regenerate the Compiler configuration with:

```bash
nik sdk install <version> --force
```

### `nik build --locked` fails in CI

`--locked` fails whenever `nik.lock` is missing or out of sync with `nik.yaml`. Run `nik pkg fetch` locally, verify the diff in `nik.lock`, and commit `nik.lock` to your repository.
