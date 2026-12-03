#!/usr/bin/env node
/**
 * Generates Devin CLI command skills from the Claude Code slash commands.
 *
 * Claude commands are user-invoked prompts, while Devin plugins expose skills as
 * slash commands. The generated files under `devin/commands/` are therefore
 * adapter files: they preserve the Claude command bodies but use Devin's
 * user-only trigger frontmatter and plugin-namespaced command references.
 *
 * `devin/commands/` belongs to this script: a run rewrites it, and `--check`
 * exits 1 if it differs from what a run would write.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { parseFrontmatter } = require('./lib/skill-lint');

const ROOT = path.resolve(__dirname, '..');
const CLAUDE_COMMANDS = path.join(ROOT, '.claude', 'commands');
const DEVIN_COMMANDS = path.join(ROOT, 'devin', 'commands');

const COMMAND_NAMES = [
  'a11y',
  'build',
  'code-simplify',
  'constraints',
  'plan',
  'review',
  'ship',
  'spec',
  'test',
  'webperf',
];

const COMMAND_REF_RE = new RegExp(
  `(?<![A-Za-z0-9_/.-])\\/(${COMMAND_NAMES.join('|')})\\b`,
  'g',
);

function splitFrontmatter(content, file) {
  const match = content.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n/);
  if (!match) throw new Error(`${file} is missing frontmatter`);
  return {
    frontmatter: match[1],
    body: content.slice(match[0].length),
  };
}

function namespaceCommandReferences(body) {
  return body.replace(COMMAND_REF_RE, '/agent-skills:$1');
}

function replaceRequired(body, from, to) {
  if (!body.includes(from)) {
    throw new Error(`command no longer contains expected Claude-specific text: ${from.slice(0, 80)}`);
  }
  return body.replace(from, to);
}

function adaptAuditBody(body, stem) {
  const persona = stem === 'a11y' ? 'accessibility-auditor' : 'web-performance-auditor';
  const output = stem === 'a11y'
    ? 'a WCAG scorecard, a ranked list of findings by severity, positive observations, and remediation guidance with code examples.'
    : 'a scorecard (only populated with sourced values), a ranked list of findings, positive observations, and proactive recommendations.';

  let adapted = replaceRequired(
    body,
    `Spawn the \`${persona}\` subagent. Pass it explicitly:`,
    `In Devin CLI and Devin Desktop, spawn the \`agent-skills:${persona}\` plugin subagent. In cloud Devin sessions, where plugin subagents do not currently load, apply the persona instructions from \`agents/${persona}.md\` inline instead. Pass the audit context explicitly:`,
  );
  adapted = replaceRequired(
    adapted,
    `The subagent returns ${output}`,
    `The audit produces ${output}`,
  );
  return adapted;
}

function adaptShipBody(body) {
  let adapted = body;
  adapted = replaceRequired(
    adapted,
    'Spawn three subagents concurrently using the Agent tool. **Issue all three Agent tool calls in a single assistant turn so they execute in parallel** — sequential calls defeat the purpose of this command.',
    'Spawn three subagents concurrently using the host\'s subagent mechanism. **Issue all three subagent calls in a single assistant turn so they execute in parallel** — sequential calls defeat the purpose of this command.',
  );
  adapted = replaceRequired(
    adapted,
    'In Claude Code, each call passes `subagent_type` matching the persona\'s `name` field:',
    'In Devin CLI, use the plugin subagent names `agent-skills:code-reviewer`, `agent-skills:security-auditor`, and `agent-skills:test-engineer`:',
  );
  adapted = replaceRequired(
    adapted,
    'In other harnesses without an Agent tool, invoke each persona\'s system prompt sequentially and treat their outputs as if returned in parallel — the merge phase still works.',
    'If parallel subagents are unavailable, invoke each persona\'s system prompt sequentially and treat their outputs as if returned in parallel — the merge phase still works.',
  );
  adapted = replaceRequired(
    adapted,
    'Constraints (from Claude Code\'s subagent model):',
    'Constraints:',
  );
  adapted = replaceRequired(
    adapted,
    '- If you need teammates that talk to each other instead of just reporting back, use Claude Code Agent Teams and reference these personas as teammate types (see `references/orchestration-patterns.md`).\n',
    '',
  );
  adapted = replaceRequired(
    adapted,
    '**Persona resolution.** If you\'ve defined your own `code-reviewer`, `security-auditor`, or `test-engineer` in `.claude/agents/` or `~/.claude/agents/`, those take precedence over this plugin\'s versions — `/agent-skills:ship` picks up your customizations automatically. This is intentional: plugin subagents sit at the bottom of Claude Code\'s scope priority table, so user-level definitions win by design.',
    '**Persona resolution.** Plugin subagents are available as `agent-skills:code-reviewer`, `agent-skills:security-auditor`, and `agent-skills:test-engineer` in Devin CLI and Devin Desktop. They are not currently loaded in cloud Devin sessions; there, invoke the persona prompts sequentially instead.',
  );
  return adapted;
}

function renderDevinSkill(sourcePath) {
  const content = fs.readFileSync(sourcePath, 'utf8');
  const { body: sourceBody } = splitFrontmatter(content, sourcePath);
  const frontmatter = parseFrontmatter(content);
  if (!frontmatter?.description) {
    throw new Error(`${sourcePath} is missing a frontmatter description`);
  }

  const stem = path.basename(sourcePath, '.md');
  let body = namespaceCommandReferences(sourceBody);
  if (stem === 'ship') body = adaptShipBody(body);
  if (stem === 'a11y' || stem === 'webperf') body = adaptAuditBody(body, stem);

  return `---\nname: ${stem}\ndescription: ${JSON.stringify(frontmatter.description)}\ntriggers:\n  - user\n---\n\n<!-- Generated from the Claude command source for ${stem} by scripts/sync-devin-commands.js. Do not edit directly. -->\n${body.replace(/^\r?\n/, '')}`;
}

function expectedFiles() {
  const files = new Map();
  for (const name of fs.readdirSync(CLAUDE_COMMANDS).sort()) {
    if (!name.endsWith('.md')) continue;
    const stem = path.basename(name, '.md');
    const target = path.join(DEVIN_COMMANDS, stem, 'SKILL.md');
    files.set(target, Buffer.from(renderDevinSkill(path.join(CLAUDE_COMMANDS, name))));
  }
  return files;
}

function toPosix(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function existingFiles(dir = DEVIN_COMMANDS) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return existingFiles(file);
    return entry.isFile() ? [file] : [];
  });
}

function check(files) {
  const problems = [];
  for (const [file, content] of files) {
    if (!fs.existsSync(file)) problems.push(`missing  ${toPosix(file)}`);
    else if (!fs.readFileSync(file).equals(content)) problems.push(`stale    ${toPosix(file)}`);
  }
  for (const file of existingFiles()) {
    if (!files.has(file)) problems.push(`unused   ${toPosix(file)}`);
  }

  for (const problem of problems) console.log(`  ✗  ${problem}`);
  if (problems.length > 0) {
    console.log(`\n${problems.length} Devin command skill(s) out of date. Run: node scripts/sync-devin-commands.js`);
    process.exit(1);
  }
  console.log(`${files.size} Devin command skills match.`);
}

function sync(files) {
  fs.rmSync(DEVIN_COMMANDS, { recursive: true, force: true });
  for (const [file, content] of files) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  console.log(`${files.size} Devin command skills written.`);
}

const files = expectedFiles();
if (process.argv.includes('--check')) check(files);
else sync(files);
