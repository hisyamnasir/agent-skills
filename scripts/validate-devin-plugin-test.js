'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const VALIDATOR = path.join(__dirname, 'validate-devin-plugin.js');

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function makeSandbox(t, manifest = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-devin-plugin-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(path.join(root, 'skills', 'example', 'SKILL.md'), '---\nname: example\ndescription: Example\n---\n');
  write(path.join(root, '.devin-plugin', 'plugin.json'), JSON.stringify({
    name: 'agent-skills',
    version: '1.0.0',
    description: 'Example plugin',
    skills: ['skills'],
    ...manifest,
  }));
  return root;
}

function run(root) {
  return spawnSync(process.execPath, [VALIDATOR], { cwd: root, encoding: 'utf8' });
}

test('the validator accepts the repository plugin manifest', () => {
  const result = run(path.join(__dirname, '..'));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Devin plugin manifest OK/);
});

test('the validator accepts a minimal valid skills plugin', (t) => {
  const result = run(makeSandbox(t));
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

for (const [name, manifest, expected] of [
  ['an invalid plugin name', { name: 'Agent_Skills' }, /name must be lowercase/],
  ['a missing version', { version: '' }, /version must be a non-empty string/],
  ['a missing description', { description: '' }, /description must be a non-empty string/],
  ['an absolute skills path', { skills: ['/tmp/skills'] }, /must stay inside the plugin/],
  ['a traversing skills path', { skills: ['../skills'] }, /must stay inside the plugin/],
  ['a missing skills path', { skills: ['missing'] }, /does not exist or is not a directory/],
]) {
  test(`the validator rejects ${name}`, (t) => {
    const result = run(makeSandbox(t, manifest));
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, expected);
  });
}

test('the validator rejects a skills path without direct skill directories', (t) => {
  const root = makeSandbox(t);
  fs.rmSync(path.join(root, 'skills', 'example', 'SKILL.md'));
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /contains no direct skill directories/);
});
