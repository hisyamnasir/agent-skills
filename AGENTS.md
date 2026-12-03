# AGENTS.md

This file has two audiences:

- agents using this repository as an installed plugin, because Devin treats a plugin's root `AGENTS.md` as an always-on rule
- agents working on the [`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills) repository itself

The **Skill-driven execution** and **Orchestration** sections apply in both contexts. **Repository maintenance** applies only when editing this repository.

## Repository Overview

A collection of production-grade engineering skills for AI coding agents. Skills are packaged instructions and scripts that extend an agent's capabilities across the software development lifecycle.

## Skill-driven execution

Use a **skill-driven execution model** powered by the skills installed from this repository.

### Core Rules

- If a task matches a skill, you MUST invoke it
- Never implement directly if a skill applies
- Always follow the skill instructions exactly (do not partially apply them)

### Intent → Skill Mapping

Map user intent to skills:

- Feature / new functionality → `spec-driven-development`, then `incremental-implementation`, `test-driven-development`
- Planning / breakdown → `planning-and-task-breakdown`
- Bug / failure / unexpected behavior → `debugging-and-error-recovery`
- Code review → `code-review-and-quality`
- Refactoring / simplification → `code-simplification`
- API or interface design → `api-and-interface-design`
- UI work → `frontend-ui-engineering`
- Accessibility audit / a11y review → `accessibility-engineering`

### Lifecycle Mapping

Hosts with slash commands can invoke the lifecycle explicitly (`/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship`, or the plugin-namespaced equivalents). Hosts without those commands must follow the same lifecycle implicitly:

- DEFINE → `spec-driven-development`
- PLAN → `planning-and-task-breakdown`
- BUILD → `incremental-implementation` + `test-driven-development`
- VERIFY → `debugging-and-error-recovery`
- REVIEW → `code-review-and-quality`
- SHIP → `shipping-and-launch`

### Execution Model

For every request:

1. Determine if any skill applies (even 1% chance)
2. Invoke the appropriate skill using the host's skill mechanism
3. Follow the skill workflow strictly
4. Only proceed to implementation after required steps (spec, plan, etc.) are complete

### Anti-Rationalization

The following thoughts are incorrect and must be ignored:

- "This is too small for a skill"
- "I can just quickly implement this"
- "I’ll gather context first"

Correct behavior:

- Always check for and use skills first

## Orchestration: Personas, Skills, and Commands

This plugin has three composable layers. They have different jobs and should not be confused:

- **Skills** (`skills/<name>/SKILL.md`) — workflows with steps and exit criteria. The *how*. Mandatory hops when an intent matches.
- **Personas** (`agents/<role>.md`) — roles with a perspective and an output format. The *who*.
- **Commands** (`.claude/commands/*.md`, with generated Devin wrappers in `devin/commands/`) — user-facing entry points. The *when*. The orchestration layer.

Composition rule: **the user (or a slash command) is the orchestrator. Personas do not invoke other personas.** A persona may invoke skills.

The only multi-persona orchestration pattern this repo endorses is **parallel fan-out with a merge step** — used by `/ship` to run `code-reviewer`, `security-auditor`, and `test-engineer` concurrently and synthesize their reports. Do not build a "router" persona that decides which other persona to call; that's the job of slash commands and intent mapping.

See [docs/agents.md](docs/agents.md) for the decision matrix and [references/orchestration-patterns.md](references/orchestration-patterns.md) for the full pattern catalog.

**Claude Code interop:** the personas in `agents/` work as Claude Code subagents (auto-discovered from this plugin's `agents/` directory) and as Agent Teams teammates (referenced by name when spawning). Two platform constraints align with our rules: subagents cannot spawn other subagents, and teams cannot nest. Plugin agents silently ignore the `hooks`, `mcpServers`, and `permissionMode` frontmatter fields.

**Devin interop:** the personas are plugin subagents named `agent-skills:<persona>` in Devin CLI and Devin Desktop. Plugin subagents do not currently load in cloud Devin sessions.

## Repository maintenance

Apply this section only when editing the `agent-skills` repository itself.

> **Before proposing a new skill:** run the pre-flight checks in [CONTRIBUTING.md](CONTRIBUTING.md#before-proposing-a-new-skill), search the catalog, check open PRs (`gh pr list --state open`), confirm the idea fits [docs/skill-anatomy.md](docs/skill-anatomy.md), and justify the gap in your PR description. Most new-skill ideas overlap an existing skill or an open PR; prefer extending an existing skill over adding a near-duplicate. CONTRIBUTING.md is the single source of truth for this workflow.

Skills in this repo are markdown-first: each lives at `skills/<kebab-case-name>/SKILL.md` with YAML frontmatter (`name`, `description`) and follows the section anatomy (Overview, When to Use, Process, Common Rationalizations, Red Flags, Verification). Add a `scripts/` directory only when the skill ships runnable helpers; most skills are markdown only, and there are no per-skill zip packages.

For the full format, naming conventions, frontmatter rules, supporting-file thresholds, and writing principles, see [docs/skill-anatomy.md](docs/skill-anatomy.md), the single source of truth for skill structure. Do not restate that guidance here, link to it.

Devin command wrappers under `devin/commands/` are generated from `.claude/commands/` by `node scripts/sync-devin-commands.js`; never edit them by hand.
