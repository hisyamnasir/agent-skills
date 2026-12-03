---
name: spec
description: "Start spec-driven development — write a structured specification before writing code"
triggers:
  - user
---

<!-- Generated from the Claude command source for spec by scripts/sync-devin-commands.js. Do not edit directly. -->
Invoke the agent-skills:spec-driven-development skill.

First check whether SPEC.md already exists in the project root — that decides which flow applies.

**New spec** (no SPEC.md): Begin by understanding what the user wants to build. Ask clarifying questions about:
1. The objective and target users
2. Core features and acceptance criteria
3. Tech stack preferences and constraints
4. Known boundaries (what to always do, ask first about, and never do)

Then generate a structured spec covering all six core areas: objective, commands, project structure, code style, testing strategy, and boundaries.

If the request bundles several independently testable capabilities, first propose a capability map (module ids, dependency direction, build order) per the skill's Phase 0 and get it approved, then spec each module in dependency order.

Save the spec as SPEC.md in the project root and confirm with the user before proceeding.

**Unrelated existing spec** (SPEC.md exists but this request is unrelated to what it describes): stop and ask whether to replace the existing spec, archive or rename it, or write the new spec at a different path. Never overwrite an existing SPEC.md without explicit approval.

**Delta spec** (SPEC.md exists and this request is a change to what it describes): do not overwrite it — write a delta spec (e.g. SPEC-<change-slug>.md) covering only the change, per the skill's Spec Evolution section, and confirm with the user before proceeding.
