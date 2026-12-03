# Devin CLI setup

This repository is a native [Devin plugin](https://docs.devin.ai/cli/extensibility/plugins/overview). The plugin loads the shared skills, the specialist subagents in `agents/`, the always-on skill-routing rule in `AGENTS.md`, and Devin-specific wrappers for the lifecycle commands.

## Install

```bash
devin plugins install addyosmani/agent-skills
```

For a local checkout or plugin development:

```bash
git clone https://github.com/addyosmani/agent-skills.git
devin plugins install --local ./agent-skills
```

Verify the installation:

```bash
devin plugins list
devin plugins info agent-skills
```

Update or remove it with:

```bash
devin plugins update agent-skills
devin plugins remove agent-skills
```

## What gets installed

| Component | Devin surface |
|---|---|
| `skills/` | Model-invoked skills such as `agent-skills:spec-driven-development` |
| `devin/commands/` | User-only lifecycle wrappers such as `/agent-skills:spec` and `/agent-skills:build` |
| `agents/` | Plugin subagents such as `agent-skills:code-reviewer` |
| `AGENTS.md` | Always-on skill-routing and orchestration guidance |

Plugin subagents currently load in Devin CLI and Devin Desktop, not in cloud Devin sessions. The skills and command wrappers are available across Devin surfaces subject to the current plugin beta limitations.

## Lifecycle commands

Devin exposes plugin skills as `/<plugin>:<skill>` slash commands. The generated wrappers preserve the Claude command workflow while using the Devin namespace:

| Devin command | Workflow |
|---|---|
| `/agent-skills:spec` | Start spec-driven development |
| `/agent-skills:constraints` | Define the project quality bar |
| `/agent-skills:plan` | Break approved work into verifiable tasks |
| `/agent-skills:build` | Implement the next task with TDD |
| `/agent-skills:build auto` | Implement the whole approved plan after one checkpoint |
| `/agent-skills:test` | Run the TDD workflow |
| `/agent-skills:review` | Run the five-axis code review |
| `/agent-skills:code-simplify` | Simplify code without changing behavior |
| `/agent-skills:ship` | Fan out specialist review subagents and produce a go/no-go decision |
| `/agent-skills:webperf` | Run a web performance audit |
| `/agent-skills:a11y` | Run an accessibility audit |

Arguments are passed through the usual Devin skill substitution. For example, `/agent-skills:build auto` substitutes `auto` for `$ARGUMENTS` in the wrapper.

The underlying full skills remain available directly, for example `/agent-skills:spec-driven-development` or `/agent-skills:test-driven-development`.

## Maintenance notes

- `.devin-plugin/plugin.json` is the native Devin manifest. Its version is kept in sync with the other plugin manifests by `scripts/validate-versions.js`.
- The wrappers in `devin/commands/` are generated from `.claude/commands/` by `node scripts/sync-devin-commands.js`. Do not edit them directly; CI checks the generated output.
- The optional scripts in `hooks/` are not wired into the Devin plugin. Devin routes skills natively, so the `session-start.sh` injection hook is intentionally unnecessary.
