import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig, cucumberReporter } from 'playwright-bdd';

const stepsGlobs = ['e2e/steps/**/*.ts', 'e2e/support/fixtures.ts'];

// Chaque job CI ne lance qu'un seul projet. Or `bddgen` régénère TOUTES les configs
// déclarées par defineBddConfig(), en parallèle (thread principal + un worker thread
// par config). Ces générateurs concurrents partagent le cache de transformation
// TypeScript de Playwright, ce qui provoque des lectures partielles de fichiers de
// steps et donc des "Missing step definitions" aléatoires.
// E2E_PROJECT restreint la génération au seul projet demandé ; non défini (local),
// le comportement reste inchangé.
const onlyProject = process.env['E2E_PROJECT'];

/** Un projet est retenu s'il correspond à E2E_PROJECT (ou à son setup/teardown). */
function isProjectSelected(name: string): boolean {
  return (
    !onlyProject ||
    name === onlyProject ||
    name === `${onlyProject}-setup` ||
    name === `${onlyProject}-teardown`
  );
}

/**
 * Déclare la config BDD d'un projet. Si le projet n'est pas sélectionné, on renvoie
 * simplement son outputDir sans l'enregistrer : il sera filtré de `projects`.
 */
function bddTestDir(name: string): string {
  const outputDir = `.features-gen/${name}`;
  if (!isProjectSelected(name)) return outputDir;
  return defineBddConfig({
    outputDir,
    featuresRoot: `e2e/features/${name}`,
    features: `e2e/features/${name}/${name}.feature`,
    steps: stepsGlobs,
  });
}

// Projet "cookies" — exécuté EN PREMIER
// Charge le vrai tarteaucitron ; teste la bannière et la page politique de cookies.
const cookiesTestDir = bddTestDir('cookies');
const vehiculesTestDir = bddTestDir('vehicules');
const batimentsTestDir = bddTestDir('batiments');
const creationSiteParcelleTestDir = bddTestDir('creation-site-parcelle');
const creationSiteBatimentTestDir = bddTestDir('creation-site-batiment');
const creationSiteFullTestDir = bddTestDir('creation-site-full');
const dashboardTestDir = bddTestDir('dashboard');
const eclairagePublicTestDir = bddTestDir('eclairage-public');
const identiteSiteTestDir = bddTestDir('identite-site');
const creationPdlTestDir = bddTestDir('creation-pdl');
const tableauPdlTestDir = bddTestDir('tableau-pdl');
const editionPdlTestDir = bddTestDir('edition-pdl');
const tableauSitesTestDir = bddTestDir('tableau-sites');
const tableauSitesEditionTestDir = bddTestDir('tableau-sites-edition');

export default defineConfig({
  fullyParallel: false,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  workers: 1,
  reporter: [
    ['list'],
    [
      'html',
      {
        outputFolder: 'playwright-report',
        open: 'never',
      },
    ],
    cucumberReporter('html', {
      outputFile: 'playwright-report/cucumber-report.html',
    }),
  ],
  use: {
    baseURL: 'http://localhost:4200',
    screenshot: 'only-on-failure',
    trace: process.env['CI'] ? 'retain-on-failure' : 'on-first-retry',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'cookies',
      testDir: cookiesTestDir,
      testIgnore:/.*/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'vehicules-setup',
      testDir: 'e2e/features/vehicules',
      testMatch: 'vehicules.setup.ts',
    },
    {
      name: 'vehicules-teardown',
      testDir: 'e2e/features/vehicules',
      testMatch: 'vehicules.teardown.ts',
    },
    {
      name: 'vehicules',
      testDir: vehiculesTestDir,
      dependencies: ['vehicules-setup'],
      teardown: 'vehicules-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'batiments-setup',
      testDir: 'e2e/features/batiments',
      testMatch: 'batiments.setup.ts',
    },
    {
      name: 'batiments-teardown',
      testDir: 'e2e/features/batiments',
      testMatch: 'batiments.teardown.ts',
    },
    {
      name: 'batiments',
      testDir: batimentsTestDir,
      dependencies: ['batiments-setup'],
      teardown: 'batiments-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'creation-site-parcelle-teardown',
      testDir: 'e2e/features/creation-site-parcelle',
      testMatch: 'creation-site-parcelle.teardown.ts',
    },
    {
      name: 'creation-site-parcelle',
      testDir: creationSiteParcelleTestDir,
      teardown: 'creation-site-parcelle-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'creation-site-batiment-teardown',
      testDir: 'e2e/features/creation-site-batiment',
      testMatch: 'creation-site-batiment.teardown.ts',
    },
    {
      name: 'creation-site-batiment',
      testDir: creationSiteBatimentTestDir,
      teardown: 'creation-site-batiment-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'creation-site-full-teardown',
      testDir: 'e2e/features/creation-site-full',
      testMatch: 'creation-site-full.teardown.ts',
    },
    {
      name: 'creation-site-full',
      testDir: creationSiteFullTestDir,
      teardown: 'creation-site-full-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'dashboard-setup',
      testDir: 'e2e/features/dashboard',
      testMatch: 'dashboard.setup.ts',
    },
    {
      name: 'dashboard-teardown',
      testDir: 'e2e/features/dashboard',
      testMatch: 'dashboard.teardown.ts',
    },
    {
      name: 'dashboard',
      testDir: dashboardTestDir,
      dependencies: ['dashboard-setup'],
      teardown: 'dashboard-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'eclairage-public-setup',
      testDir: 'e2e/features/eclairage-public',
      testMatch: 'eclairage-public.setup.ts',
    },
    {
      name: 'eclairage-public-teardown',
      testDir: 'e2e/features/eclairage-public',
      testMatch: 'eclairage-public.teardown.ts',
    },
    {
      name: 'eclairage-public',
      testDir: eclairagePublicTestDir,
      dependencies: ['eclairage-public-setup'],
      teardown: 'eclairage-public-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'identite-site-setup',
      testDir: 'e2e/features/identite-site',
      testMatch: 'identite-site.setup.ts',
    },
    {
      name: 'identite-site-teardown',
      testDir: 'e2e/features/identite-site',
      testMatch: 'identite-site.teardown.ts',
    },
    {
      name: 'identite-site',
      testDir: identiteSiteTestDir,
      dependencies: ['identite-site-setup'],
      teardown: 'identite-site-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'creation-pdl-setup',
      testDir: 'e2e/features/creation-pdl',
      testMatch: 'creation-pdl.setup.ts',
    },
    {
      name: 'creation-pdl-teardown',
      testDir: 'e2e/features/creation-pdl',
      testMatch: 'creation-pdl.teardown.ts',
    },
    {
      name: 'creation-pdl',
      testDir: creationPdlTestDir,
      dependencies: ['creation-pdl-setup'],
      teardown: 'creation-pdl-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'tableau-pdl-setup',
      testDir: 'e2e/features/tableau-pdl',
      testMatch: 'tableau-pdl.setup.ts',
    },
    {
      name: 'tableau-pdl-teardown',
      testDir: 'e2e/features/tableau-pdl',
      testMatch: 'tableau-pdl.teardown.ts',
    },
    {
      name: 'tableau-pdl',
      testDir: tableauPdlTestDir,
      dependencies: ['tableau-pdl-setup'],
      teardown: 'tableau-pdl-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'edition-pdl-setup',
      testDir: 'e2e/features/edition-pdl',
      testMatch: 'edition-pdl.setup.ts',
    },
    {
      name: 'edition-pdl-teardown',
      testDir: 'e2e/features/edition-pdl',
      testMatch: 'edition-pdl.teardown.ts',
    },
    {
      name: 'edition-pdl',
      testDir: editionPdlTestDir,
      dependencies: ['edition-pdl-setup'],
      teardown: 'edition-pdl-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'tableau-sites-setup',
      testDir: 'e2e/features/tableau-sites',
      testMatch: 'tableau-sites.setup.ts',
    },
    {
      name: 'tableau-sites-teardown',
      testDir: 'e2e/features/tableau-sites',
      testMatch: 'tableau-sites.teardown.ts',
    },
    {
      name: 'tableau-sites',
      testDir: tableauSitesTestDir,
      dependencies: ['tableau-sites-setup'],
      teardown: 'tableau-sites-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'tableau-sites-edition-setup',
      testDir: 'e2e/features/tableau-sites-edition',
      testMatch: 'tableau-sites-edition.setup.ts',
    },
    {
      name: 'tableau-sites-edition-teardown',
      testDir: 'e2e/features/tableau-sites-edition',
      testMatch: 'tableau-sites-edition.teardown.ts',
    },
    {
      name: 'tableau-sites-edition',
      testDir: tableauSitesEditionTestDir,
      dependencies: ['tableau-sites-edition-setup'],
      teardown: 'tableau-sites-edition-teardown',
      use: { ...devices['Desktop Chrome'] },
    },
  ].filter((project) => isProjectSelected(project.name)),
  webServer: {
    command: 'npm run start:local',
    url: 'http://localhost:4200',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
