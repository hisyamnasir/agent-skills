'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const SYNC = path.join(__dirname, 'sync-devin-commands.js');
const COMMANDS = path.join(ROOT, 'devin', 'commands');

function run(args) {
  return spawnSync(process.execPath, [SYNC, ...args], { cwd: ROOT, encoding: 'utf8' });
}

test('generated Devin command skills are in sync', () => {
  const result = run(['--check']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /10 Devin command skills match/);
});

test('every generated command is a user-only Devin skill', () => {
  const files = fs.readdirSync(COMMANDS).sort();
  assert.deepEqual(files, ['a11y', 'build', 'code-simplify', 'constraints', 'plan', 'review', 'ship', 'spec', 'test', 'webperf']);
  for (const name of files) {
    const content = fs.readFileSync(path.join(COMMANDS, name, 'SKILL.md'), 'utf8');
    assert.match(content, new RegExp(`^name: ${name}$`, 'm'));
    assert.match(content, /^triggers:\n  - user$/m);
    assert.match(content, /Generated from the Claude command source/);
  }
});

test('generated commands use plugin-namespaced command references', () => {
  const build = fs.readFileSync(path.join(COMMANDS, 'build', 'SKILL.md'), 'utf8');
  assert.match(build, /`\/agent-skills:build`/);
  assert.match(build, /run `\/agent-skills:spec` first/);
  assert.doesNotMatch(build, /`\/build`/);
});

test('the ship adapter uses Devin subagent guidance', () => {
  const ship = fs.readFileSync(path.join(COMMANDS, 'ship', 'SKILL.md'), 'utf8');
  assert.match(ship, /agent-skills:code-reviewer/);
  assert.match(ship, /Devin CLI and Devin Desktop/);
  assert.doesNotMatch(ship, /\.claude\/agents/);
  assert.doesNotMatch(ship, /Claude Code Agent Teams/);
});
