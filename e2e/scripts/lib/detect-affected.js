#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const RUN_ALL_TRIGGERS = [
  '.github/workflows/_test.yml',
  'playwright.config.ts',
  'angular.json',
  'proxy.conf.js',
  'proxy.develop.conf.js',
  'src/app/core/config/',
  'public/app-config.json',
  'src/app/core/',
  'src/app/shared/',
  'package.json',
  'package-lock.json',
];

function buildPathToProjects(featuresDir) {
  const map = {};

  const projectDirs = fs
    .readdirSync(featuresDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  for (const projectName of projectDirs) {
    const featureFile = path.join(featuresDir, projectName, `${projectName}.feature`);
    if (!fs.existsSync(featureFile)) continue;

    const content = fs.readFileSync(featureFile, 'utf8');
    const featureLevelTags = [];

    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith('Feature:')) break;
      const matches = trimmed.match(/@(features|domains)\/[\w-]+/g);
      if (matches) featureLevelTags.push(...matches);
    }

    for (const tag of featureLevelTags) {
      const srcPath = `src/app/${tag.slice(1)}`;
      if (!map[srcPath]) map[srcPath] = [];
      if (!map[srcPath].includes(projectName)) map[srcPath].push(projectName);
    }
  }

  return map;
}

function getChangedFiles() {
  const isCI = !!process.env['CI'];
  const baseRef = isCI
    ? `origin/${process.env['GITHUB_BASE_REF'] || 'develop'}`
    : 'origin/develop';

  const files = new Set();
  const collect = (cmd) => {
    try {
      execSync(cmd, { encoding: 'utf8' })
        .trim()
        .split('\n')
        .forEach((f) => f && files.add(f));
    } catch {
      // no diverging commits or clean tree — silently ignore
    }
  };

  collect(`git diff --name-only ${baseRef}...HEAD`);

  if (!isCI) {
    collect('git diff --name-only --cached');
    collect('git diff --name-only');
  }

  return [...files];
}

function resolveAffectedProjects(changedFiles, pathToProjects) {
  if (changedFiles.length === 0) {
    return { runAll: false, projects: [] };
  }

  if (changedFiles.some((f) => RUN_ALL_TRIGGERS.some((t) => f.startsWith(t)))) {
    return { runAll: true, projects: [] };
  }

  const projects = new Set();

  for (const file of changedFiles) {
    const e2eMatch = file.match(/^e2e\/features\/([^/]+)\//);
    if (e2eMatch) {
      projects.add(e2eMatch[1]);
      continue;
    }

    for (const [prefix, projList] of Object.entries(pathToProjects)) {
      if (file.startsWith(prefix + '/') || file === prefix) {
        projList.forEach((p) => projects.add(p));
      }
    }
  }

  return { runAll: false, projects: [...projects] };
}

module.exports = {
  RUN_ALL_TRIGGERS,
  buildPathToProjects,
  getChangedFiles,
  resolveAffectedProjects,
};
