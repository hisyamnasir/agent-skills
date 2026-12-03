---
name: a11y
description: "Run an accessibility audit via the accessibility-auditor persona"
triggers:
  - user
---

<!-- Generated from the Claude command source for a11y by scripts/sync-devin-commands.js. Do not edit directly. -->
Invoke the agent-skills:accessibility-engineering skill.

`/agent-skills:a11y` runs a dedicated accessibility audit. It checks keyboard navigation, screen reader support, color contrast, form labeling, and structural WCAG 2.2 AA compliance.

## Determine the mode

**Deep mode** — activate when any of these is available:
- An axe-core or pa11y JSON report file (generate a combined report using the audit-script path instructions in the loaded `accessibility-engineering` skill)
- A live URL — the agent can instruct the user to run the audit script above
- Chrome DevTools MCP (for live DOM inspection, contrast checking, and rendering analysis)

**Quick mode** — default when no tool output is available. Scan source code for structural anti-patterns (missing labels, div-as-button, no alt text, skipped heading levels).

## Run the audit

In Devin CLI and Devin Desktop, spawn the `agent-skills:accessibility-auditor` plugin subagent. In cloud Devin sessions, where plugin subagents do not currently load, apply the persona instructions from `agents/accessibility-auditor.md` inline instead. Pass the audit context explicitly:

- The files, components, or diff under review
- Any artifact paths (axe-core JSON, pa11y JSON, audit script output)
- The target URL or component when known
- A note on which mode you expect (Quick or Deep), so the agent surfaces missing inputs if Deep was intended

The audit produces a WCAG scorecard, a ranked list of findings by severity, positive observations, and remediation guidance with code examples.

## Output

Return the full audit report to the user. No synthesis or merge step is needed — this is a single-persona command.
