#!/usr/bin/env node

/**
 * CI-only script: detects affected E2E features and writes the result
 * to $GITHUB_OUTPUT for use in a GitHub Actions matrix strategy.
 *
 * Also works locally (prints to stdout when $GITHUB_OUTPUT is not set).
 */

const fs = require('fs');
const path = require('path');
const {
  buildPathToProjects,
  getChangedFiles,
  resolveAffectedProjects,
} = require('./lib/detect-affected');

const FEATURES_DIR = path.join(__dirname, '..', 'features');

const SKIPPED_PROJECTS = ['cookies'];

const allProjects = fs
  .readdirSync(FEATURES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .filter((d) => !SKIPPED_PROJECTS.includes(d.name))
  .map((d) => d.name);

const changedFiles = getChangedFiles();
const pathToProjects = buildPathToProjects(FEATURES_DIR);
const { runAll, projects } = resolveAffectedProjects(changedFiles, pathToProjects);

const features = (runAll ? allProjects : projects).filter(
  (f) => !SKIPPED_PROJECTS.includes(f),
);
const hasFeatures = features.length > 0;

const outputFile = process.env['GITHUB_OUTPUT'];

if (outputFile) {
  fs.appendFileSync(outputFile, `has_features=${hasFeatures}\n`);
  fs.appendFileSync(outputFile, `features=${JSON.stringify(features)}\n`);
} else {
  console.log(`has_features=${hasFeatures}`);
  console.log(`features=${JSON.stringify(features)}`);
}

if (hasFeatures) {
  console.log(`Affected features: ${features.join(', ')}`);
} else {
  console.log('No affected features detected — E2E tests will be skipped.');
}
