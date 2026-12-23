import { createBdd } from 'playwright-bdd';
import * as fs from 'fs';
import { test, expect } from '../support/fixtures';
import { eclairagePublicPage } from '../support/selectors';
import { TEST_CREATED_IDS_PATH } from '../features/eclairage-public/eclairage-public.paths';

const { When, Then } = createBdd(test);

// ── Helpers ──────────────────────────────────────────────────────────────────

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

function saveTestCreatedId(id: string): void {
  let ids: string[] = [];
  if (fs.existsSync(TEST_CREATED_IDS_PATH)) {
    ids = JSON.parse(fs.readFileSync(TEST_CREATED_IDS_PATH, 'utf-8')) as string[];
  }
  ids.push(id);
  fs.writeFileSync(TEST_CREATED_IDS_PATH, JSON.stringify(ids, null, 2));
}

function getAddModal(page: import('@playwright/test').Page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: eclairagePublicPage.addModalTitle }) });
}

function getEditModal(page: import('@playwright/test').Page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: eclairagePublicPage.editModalTitle }) });
}

// ── Affichage ─────────────────────────────────────────────────────────────────

Then('le graphique de consommation éclairage public est affiché', async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(eclairagePublicPage.urlPath));
  await expect(
    page.getByRole('heading', { name: eclairagePublicPage.heading, level: 2, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: eclairagePublicPage.graphTitle, level: 2 }),
  ).toBeVisible();
});

Then(
  'la card {string} affiche les données "Points lumineux" et "Consommation"',
  async ({ page }, year: string) => {
    const card = page.getByLabel(eclairagePublicPage.historiqueCardByYear(year), { exact: true });
    await expect(card.getByLabel(eclairagePublicPage.pointsSectionLabel, { exact: true })).toBeVisible();
    await expect(card.getByLabel(eclairagePublicPage.consoSectionLabel, { exact: true })).toBeVisible();
  },
);

// ── Formulaire d'ajout ────────────────────────────────────────────────────────

When(
  'je sélectionne l\'année {string} dans le formulaire éclairage public',
  async ({ page, sharedState }, year: string) => {
    sharedState.eclairageYear = year;
    const modal = getAddModal(page);
    await modal.locator('actee-select-input').click();
    const option = page
      .getByRole('option', { name: year, exact: true })
      .and(page.locator(':not([disabled])'));
    await option.click();
    await page.mouse.click(5, 5);
    await page.locator('.actee-select-input__backdrop').waitFor({ state: 'hidden' });
    await expect(modal.locator('actee-select-input')).toContainText(year);
  },
);

When('je valide l\'ajout des consommations éclairage public', async ({ page }) => {
  const responsePromise = page.waitForResponse(
    (res) =>
      res.url().includes('/api/v1/consommations-eclairage-public') &&
      res.request().method() === 'POST',
  );

  const modal = getAddModal(page);
  await modal.getByRole('button', { name: eclairagePublicPage.validateButton }).click();

  const response = await responsePromise;
  const data = (await response.json()) as { id: string };
  saveTestCreatedId(data.id);
});

Then('une notification de succès éclairage public est affichée', async ({ page, sharedState }) => {
  const year = sharedState.eclairageYear ?? '';
  await expect(
    page.getByText(
      new RegExp(
        `Vos consommations d.éclairage public pour l.année\\s+${year}.*enregistr`,
        'i',
      ),
    ),
  ).toBeVisible({ timeout: 10_000 });
});

// ── Modification ──────────────────────────────────────────────────────────────

When('je modifie la consommation éclairage public dans le formulaire', async ({ page, sharedState }) => {
  const modal = getEditModal(page);

  const pointsInput = modal
    .locator('actee-form-field')
    .filter({ hasText: eclairagePublicPage.pointsInputLabel })
    .locator('input');
  const currentPoints = await pointsInput.inputValue();
  const pointsAfter = (Number(currentPoints) || 0) + 1;
  sharedState.eclairagePointsAfter = pointsAfter;
  await pointsInput.fill(String(pointsAfter));

  const consoInput = modal
    .locator('actee-form-field')
    .filter({ hasText: eclairagePublicPage.consoInputLabel })
    .locator('input');
  const currentConso = await consoInput.inputValue();
  const consoAfter = (Number(currentConso) || 0) + 1;
  sharedState.eclairageConsoAfter = consoAfter;
  await consoInput.fill(String(consoAfter));
});

Then(
  "l'historique affiche la valeur de consommation modifiée pour l'année {string}",
  async ({ page, sharedState }, year: string) => {
    const card = page.getByLabel(eclairagePublicPage.historiqueCardByYear(year), { exact: true });
    const consoBlock = card.getByLabel(eclairagePublicPage.consoSectionLabel, { exact: true });
    const consoPattern = toFlexibleGroupedNumberPattern(sharedState.eclairageConsoAfter!);

    await expect(
      consoBlock.getByRole('status', { name: eclairagePublicPage.consoValueStatusLabel }),
    ).toContainText(new RegExp(`${consoPattern}`, 'i'));
  },
);

Then(
  "l'année {string} est affichée en lecture seule dans le formulaire éclairage public",
  async ({ page }, year: string) => {
    const modal = getEditModal(page);
    // Dans le formulaire d'édition, l'année est affichée en texte (pas d'input select)
    await expect(modal.getByText(year)).toBeVisible();
    await expect(modal.locator('actee-select-input')).not.toBeVisible();
  },
);
