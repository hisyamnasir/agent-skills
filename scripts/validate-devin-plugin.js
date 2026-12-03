#!/usr/bin/env node
/**
 * Validates the native Devin CLI plugin manifest and skill paths.
 *
 * This checks the repository-specific contract that `.devin-plugin/plugin.json`
 * describes a skills plugin whose configured skill directories exist and contain
 * SKILL.md files. Version parity with the other plugin manifests is covered by
 * validate-versions.js; generated command freshness is covered by
 * sync-devin-commands.js --check.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, '.devin-plugin', 'plugin.json');
const NAME_RE = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch (error) {
    fail(`cannot read .devin-plugin/plugin.json: ${error.message}`);
  }
}

function validateName(manifest, errors) {
  if (typeof manifest.name !== 'string' || !NAME_RE.test(manifest.name)) {
    errors.push('name must be lowercase alphanumeric with single - or . separators');
  }
}

function validateMetadata(manifest, errors) {
  for (const field of ['version', 'description']) {
    if (typeof manifest[field] !== 'string' || manifest[field].trim() === '') {
      errors.push(`${field} must be a non-empty string`);
    }
  }
}

function skillEntries(manifest, errors) {
  const value = manifest.skills ?? 'skills';
  const entries = Array.isArray(value) ? value : [value];
  if (typeof value !== 'string' && !Array.isArray(value)) {
    errors.push('skills must be a string or an array of strings');
    return [];
  }
  if (entries.length === 0) {
    errors.push('skills must not be empty for this plugin');
    return [];
  }
  for (const entry of entries) {
    if (typeof entry !== 'string' || entry.trim() === '') {
      errors.push('skills entries must be non-empty strings');
    }
  }
  return entries.filter((entry) => typeof entry === 'string' && entry.trim() !== '');
}

function validateSkillPath(entry, errors) {
  if (path.isAbsolute(entry) || entry.startsWith('~') || entry.split(/[\\/]+/).includes('..')) {
    errors.push(`skills path ${entry} must stay inside the plugin`);
    return;
  }

  const dir = path.resolve(ROOT, entry);
  if (!dir.startsWith(ROOT + path.sep)) {
    errors.push(`skills path ${entry} must stay inside the plugin`);
    return;
  }
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    errors.push(`skills path ${entry} does not exist or is not a directory`);
    return;
  }

  const skillFiles = fs.readdirSync(dir, { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => path.join(dir, item.name, 'SKILL.md'))
    .filter((file) => fs.existsSync(file));

  if (skillFiles.length === 0) {
    errors.push(`skills path ${entry} contains no direct skill directories with SKILL.md`);
  }
}

const manifest = readManifest();
const errors = [];
validateName(manifest, errors);
validateMetadata(manifest, errors);
for (const entry of skillEntries(manifest, errors)) validateSkillPath(entry, errors);

if (errors.length > 0) {
  for (const error of errors) console.error(`error: ${error}`);
  process.exit(1);
}

console.log(`Devin plugin manifest OK (${manifest.name}@${manifest.version}).`);
