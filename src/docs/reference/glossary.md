# Glossary

Nikrun uses one word per concept in the `nik` CLI, the VS Code extension, and this documentation. Terms are grouped by what you do with them.

## Projects

| Term | Meaning |
| :--- | :--- |
| **Project** | A folder with a `nik.yaml` in its root. |
| **Project Manifest** | The `nik.yaml` file you maintain. It declares the project type, compiler version, build settings, dependencies, and profiles. See [Manifest Reference](./manifest). |
| **Project type** | What the project produces: a `program` (executable), a `library` (shared library), or a `package` (Pascal source that other projects use). |
| **Profile** | A named build configuration, such as `debug` or `release`. Select one with `-p <name>`. |
| **Target** | The CPU and operating system you build for, written `<cpu>-<os>`, for example `x86_64-win64` or `aarch64-darwin`. The platform you build on is the **host**. |

## Dependencies

| Term | Meaning |
| :--- | :--- |
| **Dependency** | An entry under `dependencies:` in `nik.yaml`. |
| **Package** | A project of type `package` that others can depend on. In everyday use, "a package" means a dependency's source, fetched from Git, an archive, or a folder. See [Packages](../packages). |
| **Lockfile** | `nik.lock`, generated automatically by `nik`. It pins exact versions, Git commits, and SHA-256 hashes. Commit it. |
| **Package cache** | Read-only, user-wide storage for downloaded package sources (`~/.nikrun/cache/pkg/`). |

## Compiler and SDK

| Term | Meaning |
| :--- | :--- |
| **SDK** | Everything `nik` installs to compile and cross-compile Free Pascal code. It lives in `~/.nikrun/sdk/` and is managed with `nik sdk`. See [SDK](../sdks). |
| **SDK component** | One installable part of the SDK. There are five kinds: Compiler, Target Units, Cross-Tools, Sysroot, and Documentation. |
| **Compiler** | A self-contained Free Pascal compiler for your host, with its standard units and sources. |
| **Target Units** | Precompiled standard units for a target other than your host. |
| **Cross-Tools** | Host-specific GNU binutils (assembler and linker) for cross-compiling to Linux. |
| **Sysroot** | A minimal Linux C runtime that cross-linking needs. |
| **Documentation** | Free Pascal documentation for offline reference and code intelligence. |

## Build Output

| Term | Meaning |
| :--- | :--- |
| **Build cache** | Project-local `.nik/cache/`, holding compiled units per compiler and profile. |
| **Output** | The built executable or library, written to `.nik/bin/`. |

## Internal Files

You rarely need to touch these.

| Term | Meaning |
| :--- | :--- |
| **Component Manifest** | `component.json`, metadata inside every SDK component. `nik` uses it to verify integrity. See [Manifest Reference](./manifest#_3-component-manifest-component-json). |
| **SDK Index** | `index.json`, the remote catalog of available SDK components and their checksums. |
