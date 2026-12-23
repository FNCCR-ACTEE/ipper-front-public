import { createBdd } from 'playwright-bdd';
import * as fs from 'fs';
import { test, expect } from '../support/fixtures';
import { vehiculesPage } from '../support/selectors';
import { TEST_CREATED_IDS_PATH } from '../features/vehicules/vehicules.paths';

const { When, Then } = createBdd(test);

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseFrNumber(value: string): number {
  return Number.parseFloat(value.replace(/\s/g, '').replace(',', '.'));
}

function toFlexibleGroupedNumberPattern(value: number): string {
  const digits = Math.trunc(value).toString();
  if (digits.length <= 3) return digits;

  const firstGroupLength = digits.length % 3 || 3;
  const parts = [digits.slice(0, firstGroupLength)];
  for (let index = firstGroupLength; index < digits.length; index += 3) {
    parts.push(digits.slice(index, index + 3));
  }
  return parts
    .map((part, index) => (index === 0 ? part : `(?:[\\s\\u202f]?${part})`))
    .join('');
}

function saveTestCreatedId(id: number): void {
  let ids: number[] = [];
  if (fs.existsSync(TEST_CREATED_IDS_PATH)) {
    ids = JSON.parse(fs.readFileSync(TEST_CREATED_IDS_PATH, 'utf-8')) as number[];
  }
  ids.push(id);
  fs.writeFileSync(TEST_CREATED_IDS_PATH, JSON.stringify(ids, null, 2));
}

function getAddModal(page: import('@playwright/test').Page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: vehiculesPage.addModalTitle }) });
}

function getEditModal(page: import('@playwright/test').Page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: vehiculesPage.editModalTitle }) });
}

// ── Affichage ─────────────────────────────────────────────────────────────────

Then('le graphique de consommation véhicules est affiché', async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(vehiculesPage.urlPath));
  await expect(
    page.getByRole('heading', { name: vehiculesPage.heading, level: 2, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: vehiculesPage.graphTitle, level: 2 }),
  ).toBeVisible();
});

Then(
  'les filtres "Tous", "Essence", "Diesel", "GNR" sont disponibles sous l\'onglet "Thermique"',
  async ({ page }) => {
    await expect(page.getByRole('button', { name: vehiculesPage.chartFilterTous })).toBeVisible();
    await expect(
      page.getByRole('button', { name: vehiculesPage.chartFilterEssence }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: vehiculesPage.chartFilterDiesel }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: vehiculesPage.chartFilterGNR })).toBeVisible();
  },
);

Then("l'onglet {string} est disponible", async ({ page }, tabName: string) => {
  await expect(page.getByRole('button', { name: tabName })).toBeVisible();
});


Then(
  'la card {string} affiche les consommations pour "Essence", "Diesel", "GNR" et "Électrique"',
  async ({ page }, year: string) => {
    const card = page.getByLabel(vehiculesPage.historiqueCardByYear(year), { exact: true });
    await expect(card.getByLabel(vehiculesPage.essenceSectionLabel, { exact: true })).toBeVisible();
    await expect(card.getByLabel(vehiculesPage.dieselSectionLabel, { exact: true })).toBeVisible();
    await expect(card.getByLabel(vehiculesPage.gnrSectionLabel, { exact: true })).toBeVisible();
    await expect(
      card.getByLabel(vehiculesPage.electriqueSectionLabel, { exact: true }),
    ).toBeVisible();
  },
);

// ── Filtres graphique ─────────────────────────────────────────────────────────

When('je sélectionne le filtre véhicules {string}', async ({ page }, filterName: string) => {
  await page.getByRole('button', { name: filterName, exact: true }).click();
});

When("je clique sur l'onglet véhicules {string}", async ({ page }, tabName: string) => {
  await page.getByRole('button', { name: tabName, exact: true }).click();
});

Then('le filtre {string} est actif', async ({ page }, filterName: string) => {
  await expect(
    page.locator('ipper-chart-filter-radio').filter({ hasText: filterName }).locator('button'),
  ).toHaveClass(/selected/);
});

Then("l'onglet {string} est actif", async ({ page }, tabName: string) => {
  // Le tab-switch n'expose pas aria-pressed — on vérifie l'effet visible :
  // si Électrique est actif, les filtres thermiques sont masqués
  if (tabName === vehiculesPage.electriqueTab) {
    await expect(
      page.getByRole('button', { name: vehiculesPage.chartFilterTous }),
    ).not.toBeVisible();
  } else {
    await expect(page.getByRole('button', { name: vehiculesPage.chartFilterTous })).toBeVisible();
  }
});

Then('le titre du graphique indique {string}', async ({ page }, keyword: string) => {
  await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: keyword })).toBeVisible();
});

// ── Formulaire d'ajout ────────────────────────────────────────────────────────


When(
  'je sélectionne l\'année {string} dans le formulaire véhicules',
  async ({ page, sharedState }, year: string) => {
    sharedState.vehiculesYear = year;
    const modal = getAddModal(page);
    await modal.locator('actee-select-input').click();
    const option = page
      .getByRole('option', { name: year, exact: true })
      .and(page.locator(':not([disabled])'));
    await option.click();
    // Le backdrop CDK couvre tout le viewport — on clique dans un coin éloigné du panel pour déclencher le backdropClick
    await page.mouse.click(5, 5);
    await page.locator('.actee-select-input__backdrop').waitFor({ state: 'hidden' });
    await expect(modal.locator('actee-select-input')).toContainText(year);
  },
);

When('je renseigne les consommations pour tous les types de véhicules', async ({ page }) => {
  const modal = getAddModal(page);

  const energies: Array<{ group: string; energy: string }> = [
    { group: vehiculesPage.addModalEssenceGroup, energy: 'essence' },
    { group: vehiculesPage.addModalDieselGroup, energy: 'diesel' },
    { group: vehiculesPage.addModalGNRGroup, energy: 'GNR' },
    { group: vehiculesPage.addModalElectriqueGroup, energy: 'electrique' },
  ];

  for (const { group, energy } of energies) {
    const section = modal.getByLabel(group, { exact: true });
    await section.getByLabel(vehiculesPage.nombreVehiculesFieldLabel).fill('10');
    await section.getByLabel(vehiculesPage.donneeVehicules(energy)).fill('5000');
  }
});

When('je valide l\'ajout des consommations véhicules', async ({ page }) => {
  const responsePromise = page.waitForResponse(
    (res) =>
      res.url().includes('/api/v1/consommations-vehicules') && res.request().method() === 'POST',
  );

  const modal = getAddModal(page);
  await modal.getByRole('button', { name: vehiculesPage.validateButton }).click();

  const response = await responsePromise;
  const data = (await response.json()) as { id: number };
  saveTestCreatedId(data.id);
});

Then('une notification de succès véhicules est affichée', async ({ page, sharedState }) => {
  const year = sharedState.vehiculesYear ?? '';
  await expect(
    page.getByText(
      new RegExp(`Vos consommations de v.hicules pour l.ann.e\\s+${year}.*enregistr`, 'i'),
    ),
  ).toBeVisible({ timeout: 10_000 });
});

Then('le formulaire est fermé', async ({ page }) => {
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

// ── Validation formulaire ─────────────────────────────────────────────────────

When(
  'je renseigne uniquement le nombre de véhicules {string} sans la consommation associée',
  async ({ page }, energyLabel: string) => {
    const modal = getAddModal(page);
    const section = modal.getByLabel(energyLabel, { exact: true });
    await section.getByLabel(vehiculesPage.nombreVehiculesFieldLabel).fill('10');
    await page.keyboard.press('Tab');
  },
);

When(
  'je renseigne uniquement la consommation {string} sans le nombre de véhicules associé',
  async ({ page }, energyLabel: string) => {
    const modal = getAddModal(page);
    const section = modal.getByLabel(energyLabel, { exact: true });
    await section.getByLabel(vehiculesPage.donneeVehicules('essence')).fill('5000');
    await page.keyboard.press('Tab');
  },
);

// ── Modification ──────────────────────────────────────────────────────────────


When(
  'je modifie la consommation {string} dans le formulaire véhicules',
  async ({ page, sharedState }, energyLabel: string) => {
    const modal = getEditModal(page);
    const section = modal.getByLabel(energyLabel, { exact: true });

    const vehInput = section.getByLabel(vehiculesPage.editModalEssenceNombreVehicules);
    const currentVeh = await vehInput.inputValue();
    const vehAfter = (parseFrNumber(currentVeh) || 0) + 1;
    sharedState.vehiculesEssenceVehAfter = vehAfter;
    await vehInput.fill(String(vehAfter));

    const donneInput = section.getByLabel(vehiculesPage.editModalEssenceDonneeTousVehicules);
    const currentConso = await donneInput.inputValue();
    const consoAfter = Number(((parseFrNumber(currentConso) || 0) + 1).toFixed(2));
    sharedState.vehiculesEssenceConsoAfter = consoAfter;
    await donneInput.fill(String(consoAfter));
  },
);

Then(
  "l'historique affiche la valeur essence modifiée pour l'année {string}",
  async ({ page, sharedState }, year: string) => {
    const card = page.getByLabel(vehiculesPage.historiqueCardByYear(year), { exact: true });
    const essenceBlock = card.getByLabel(vehiculesPage.essenceSectionLabel, { exact: true });

    const vehPattern = toFlexibleGroupedNumberPattern(sharedState.vehiculesEssenceVehAfter!);
    const consoPattern = toFlexibleGroupedNumberPattern(
      Math.trunc(sharedState.vehiculesEssenceConsoAfter!),
    );
    const decimals = String(sharedState.vehiculesEssenceConsoAfter!).split('.')[1] ?? '';

    await expect(
      essenceBlock.getByRole('status', { name: vehiculesPage.essenceVehiclesStatusLabel }),
    ).toContainText(new RegExp(`${vehPattern}\\s+v.hicules?`, 'i'));

    const consoRegex =
      decimals.length > 0
        ? new RegExp(`${consoPattern}[\\.,]${decimals}\\s+L`, 'i')
        : new RegExp(`${consoPattern}\\s+L`, 'i');

    await expect(
      essenceBlock.getByRole('status', { name: vehiculesPage.essenceConsoStatusLabel }),
    ).toContainText(consoRegex);
  },
);

Then(
  "l'année {string} est affichée en lecture seule dans le formulaire véhicules",
  async ({ page }, year: string) => {
    const modal = getEditModal(page);
    // Dans le formulaire d'édition, l'année est affichée dans .conso-annee (pas d'input select)
    await expect(modal.getByText(year)).toBeVisible();
    await expect(modal.locator('actee-select-input')).not.toBeVisible();
  },
);

// ── Steps conservés de l'ancienne version ─────────────────────────────────────

Then(
  "la page Véhicules affiche le graphique, les filtres thermiques et l'historique",
  async ({ page }) => {
    await expect(page).toHaveURL(new RegExp(vehiculesPage.urlPath));
    await expect(
      page.getByRole('heading', { name: vehiculesPage.heading, level: 2, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: vehiculesPage.graphTitle, level: 2 }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: vehiculesPage.historiqueHeading, level: 2 }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: vehiculesPage.chartFilterTous })).toBeVisible();
    await expect(
      page.getByRole('button', { name: vehiculesPage.chartFilterEssence }),
    ).toBeVisible();
    await expect(
      page
        .getByLabel(new RegExp(`^${vehiculesPage.historiqueCardLabelPrefix}`))
        .first(),
    ).toBeVisible();
  },
);
