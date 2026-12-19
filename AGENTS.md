# AI Agent Guidelines: Nikrun Web

This repository contains the website `nikrun.dev` (VitePress). The user documentation lives in `src/docs/` and is the single source of truth for end users. These guidelines describe how that documentation is structured and written. Follow them for every change in `src/docs/`.

See also the workspace-level `AGENTS.md` (terminology, git worktrees, pre-production policy).

## Documentation structure

The sidebar in `.vitepress/config.mts` follows the lifecycle of a project. Keep this order when adding or moving pages:

| Group | Pages | Purpose |
| :--- | :--- | :--- |
| Getting Started | Overview, Installation, Quickstart | Understand, install, first project (build, run, test, package) |
| Guides | Project, Packages, Building, Running, Testing, Cross-Compiling, SDK | One user goal per page, in the order people need them |
| Tools & Integrations | VS Code, CI/CD, AI Agents | The same workflow in editor, CI, and agents |
| Reference | CLI, Manifest & Lockfile, Paths & Environment, Glossary, Changelog, FAQ & Licensing, Online Presences | Lookup material, complete and terse |

Rules:

- **Guides answer one user goal.** Start every page with one or two sentences that say what the reader can do afterwards.
- **Guides are ordered.** Every guide and tool page ends with a `Next Steps` section with two or three links to the logically following pages.
- **Reference is for lookup.** Internals (directory layouts, `component.json`, `index.json`, NDJSON event details, settings and command tables) belong in the reference, or in a clearly marked `Reference` section at the end of a guide.
- **The overview tells the story.** It explains how the pieces fit together and the few core ideas. It does not define terms in tables; the glossary does.
- **Quickstart reaches the whole workflow:** install, compiler, init, build and run, test, add a package, editor.

## One home per topic

Every fact has exactly one home. Other pages summarize in at most a sentence and link.

| Topic | Home |
| :--- | :--- |
| Version, icon, file properties, profiles, targets, `nik.yaml` structure | Project |
| Build cache, output binaries, locked and offline builds | Building |
| Dependencies, package cache, `nik.lock` | Packages |
| Test discovery, coverage, test output | Testing |
| Compiler versions and SDK component management | SDK |
| Target matrix, cross-tools, sysroots | Cross-Compiling |
| `--json`, `--json-stream`, command flags | CLI reference |
| Schemas and file formats | Manifest reference |
| Terminology | Glossary |

When you find the same content on two pages, keep it where it belongs and replace the other copy with a link.

## Terminology

One word per concept, matching the CLI, the VS Code extension, and [the glossary](src/docs/reference/glossary.md). Do not introduce synonyms.

- **Project**: a folder with a `nik.yaml`. **Project type**: `program`, `library`, or `package`.
- **Package**: a project of type `package` that others depend on, or the source of a dependency. Use **dependency** for the entry in `dependencies:`.
- **Lockfile** (`nik.lock`): generated automatically by `nik`, never edited by hand, committed to version control. Always mention that it is generated.
- **SDK**: umbrella term and the `nik sdk` command. Do not use "SDK" for a single installed version; say "Compiler 3.2.4".
- **SDK component**: Compiler, Target Units, Cross-Tools, Sysroot, Documentation.
- **Target** is `<cpu>-<os>`; the platform you build on is the **host**. Do not alternate with "platform" or "triplet" in prose.
- **Profile**, **Build cache**, **Output** as defined in the glossary.
- `component.json` and `index.json` are implementation details. Mention them only in reference sections.
- Keep "package" as the project type name; the glossary disambiguates its two meanings.
- Prose says **Nikrun**; the binary is `nik`; **Free Pascal** has a space.

## Writing style

- **Say what something is.** Do not define a thing by listing what it is not.
- **Inline code is for what the reader types or copies:** commands, flags, `nik.yaml` keys, file names at first mention in a section. Write concepts in plain prose ("the lockfile", "a release build") and link them at first use.
- **No inline code in headings** outside the reference.
- **Prefer code blocks and examples** over lists of technical terms. Keep table cells free of backticks unless they hold literal input.
- **Leave out internals** the reader does not need (`.ppu` layout, `ppcross*`, glibc versions) or move them to the reference.
- No marketing tone, no dashes as a stylistic device. Use commas, colons, and full stops.
- Use UI names (sidebar views, menu entries) in bold or plain text, not in code formatting.

## Consistency check before you finish

Equivalent things get equivalent structure. After every change to a page, compare sibling sections with each other and fix differences before you report the work as done.

- **Parallel sections use the same shape.** If one section on a page covers several ways of doing something (for example WinGet and script for the CLI), every comparable section uses the same pattern. Give each way its own subheading, in the same order and at the same level. Do not describe one section in subsections and the next in a single paragraph.
- **Cover every real option.** List all supported ways to perform a task, not only the main one. For the VS Code extension these are the Marketplace or Extensions view, the command line, and a `.vsix` file. Ask: which other ways does this tool support, and does each section name them?
- **Same sections, same names.** Parts of a page that cover the same lifecycle (install, update, uninstall) use identical heading names and order. Leave out a subsection only if it does not exist for that part, and say why in one sentence when the reader would expect it.
- **Same depth.** Comparable sections have a similar level of detail: command, short explanation, and where relevant a flags table or code group per platform.
- **Check page-wide, not per edit.** Before finishing, read the heading outline of the whole page (`Select-String -Pattern '^#{1,4} '`) and check that it is symmetrical. Apply the same check to the same section across related pages, for example install instructions in the Quickstart, Installation, and VS Code pages.

## One name per kind of thing

Name things by what they are for the reader, not by the technology behind them. The same kind of thing gets the same name everywhere on a page and across pages. Never use two different words for the same kind, and never use one word for two kinds.

- **Before you name a heading, look up the name.** Search `src/docs/` for existing headings of the same kind and reuse the established term. If none exists, pick one term and add it to the table below.
- **Technology is not a name.** "Script", "command line", "one-liner", "installer" and "CLI call" all describe a command you run in the terminal. Use the one term from the table.
- **Check the whole outline.** If two sections that do the same job have different names, rename one. Do not keep both because each is technically correct.

### Installation methods

| Kind | Heading | Examples |
| :--- | :--- | :--- |
| Platform package manager | `Package Manager` | WinGet |
| A command you run in the terminal | `Terminal` | install script from nikrun.dev, `code --install-extension` |
| Marketplace or in-app store page | `Marketplace` | Visual Studio Marketplace page |
| In-app UI | `Extensions View` | VS Code Extensions view |
| Downloaded file, installed by hand | `Manual Download` | CLI `.zip` archive, extension `.vsix` |

Order the methods the same way on every part of a page: package manager, terminal, marketplace, in-app UI, manual download. Leave out only the kinds that do not exist for that part.

When you add a new naming decision (for any kind of thing, not only installation), extend this table.

## Mechanics

- Files are UTF-8 without BOM. Check for mojibake such as `â€”` after edits.
- Renaming a heading changes its anchor. Search `src/docs/` and `.vitepress/` for inbound links before you rename one.
- New pages need a sidebar entry in `.vitepress/config.mts`. The build also generates `llms` artifacts from the sidebar, so every sidebar link must point to an existing source file.
- `src/docs/reference/changelog*.md` and `src/public/schemas/*.json` are generated by the `predev` and `prebuild` scripts. Do not edit them by hand.
- The brand submodule must be initialized (`git submodule update --init --depth 1`) before `npm run dev` or `npm run build` works in a fresh worktree.
- Verify with `npm run build` before you finish.
