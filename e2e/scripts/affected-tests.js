#!/usr/bin/env node

/**
 * Runs only the Playwright projects impacted by files changed since the base branch.
 *
 * The mapping is built at runtime by parsing the @features/* and @domains/* tags declared
 * in each .feature file — no manual maintenance needed when features are added.
 *
 * Local : compares committed + staged + unstaged changes against origin/develop
 * CI    : compares branch HEAD against origin/$GITHUB_BASE_REF (requires fetch-depth: 0)
 *
 * Full suite triggers  : playwright.config.ts, src/app/core/, src/app/shared/
 * Project-scoped       : e2e/features/<project>/* → runs only that project
 * Source-mapped        : src/app/features|domains/* → resolved via .feature tags
 * Ignored              : e2e/scripts/*, e2e/steps/*, e2e/support/*
 */

const path = require('path');
const { spawnSync } = require('child_process');
const {
  buildPathToProjects,
  getChangedFiles,
  resolveAffectedProjects,
} = require('./lib/detect-affected');

const FEATURES_DIR = path.join(__dirname, '..', 'features');

const changedFiles = getChangedFiles();

if (changedFiles.length === 0) {
  console.log('No changed files detected — skipping E2E tests.');
  process.exit(0);
}

const pathToProjects = buildPathToProjects(FEATURES_DIR);
const { runAll, projects } = resolveAffectedProjects(changedFiles, pathToProjects);

if (runAll) {
  console.log('Infrastructure files changed — running all E2E tests.');
  const result = spawnSync('npx', ['playwright', 'test'], { stdio: 'inherit' });
  process.exit(result.status ?? 0);
}

if (projects.length === 0) {
  console.log('No E2E-mapped source changes detected — skipping E2E tests.');
  process.exit(0);
}

console.log(`Affected E2E projects: ${projects.join(', ')}`);

const result = spawnSync(
  'npx',
  ['playwright', 'test', ...projects.flatMap((p) => ['--project', p])],
  { stdio: 'inherit' },
);
process.exit(result.status ?? 0);
