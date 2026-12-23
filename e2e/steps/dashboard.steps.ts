import { createBdd } from 'playwright-bdd';
import type { Locator } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import {
  accueil,
  creationSite,
  creationPdl,
  dashboardKpis,
  dashboardCtas,
  dashboardTodo,
  favoriteOpSelection,
} from '../support/selectors';
import { dashboardKpisExpected } from '../support/expected';

const { Given, When, Then } = createBdd(test);

/** Les cartes s'affichent à 0 le temps que GET /kpis réponde. */
async function kpiCount(card: Locator): Promise<number> {
  const text = await card.locator(dashboardKpis.value).textContent();
  return Number((text ?? '').replace(/[\u202f\u00a0\s]/g, ''));
}

Then("la page d'accueil est affichée", async ({ page }) => {
  await expect(page.getByRole('heading', { name: accueil.heading })).toBeVisible();
  await expect(page.getByText(accueil.welcomeText)).toBeVisible();
});

Then('je dois avoir les kpis correctes sur mon dashboard', async ({ page }) => {
  // TODO a11y: ajouter role="region" aria-label="Indicateurs clés" sur le template ipper-dashboard-kpis, puis remplacer par page.getByRole('region', { name: 'Indicateurs clés' })
  const container = page.locator(dashboardKpis.container);
  await expect(container).toBeVisible();

  const { labels } = dashboardKpisExpected;
  // TODO a11y: ajouter role="group" aria-label="<label du KPI>" sur chaque carte dans le template ipper-dashboard-kpis, puis remplacer par container.getByRole('group', { name: '<label>' })
  const cards = container.locator(dashboardKpis.card);

  // TODO: ajuster les valeurs attendues lorsque le JDD pour le test E2E sera mis en place

  // Surface totale
  // TODO a11y: après ajout des rôles dans le template, remplacer par container.getByRole('group', { name: 'Surface totale' }) + toContainText('m²')
  const surfaceCard = cards.filter({ hasText: labels.surfaceTotale });
  await expect(surfaceCard).toBeVisible();
  await expect(surfaceCard.locator(dashboardKpis.value)).toContainText('m²');

  // Sites au total — vérifie > 0
  // TODO a11y: après ajout des rôles dans le template, remplacer par container.getByRole('group', { name: 'Sites au total' })
  const sitesCard = cards.filter({ hasText: labels.sitesAuTotal });
  await expect(sitesCard).toBeVisible();
  await expect.poll(() => kpiCount(sitesCard)).toBeGreaterThan(0);

  // Points de livraison — vérifie > 0
  // TODO a11y: après ajout des rôles dans le template, remplacer par container.getByRole('group', { name: 'Points de livraison' })
  const pdlCard = cards.filter({ hasText: labels.pointsDeLivraison });
  await expect(pdlCard).toBeVisible();
  await expect.poll(() => kpiCount(pdlCard)).toBeGreaterThan(0);
});

// ─── KPIs ─────────────────────────────────────────────────────────────────────

Then('le titre des KPIs mentionne le nom de l\'organisation', async ({ page }) => {
  const title = page.locator(dashboardKpis.container).locator(dashboardKpis.titleSelector);
  await expect(title).toBeVisible();
  await expect(title).toContainText(dashboardKpis.titlePrefix);
  // Vérifier qu'un nom d'organisation non vide suit le préfixe
  const text = await title.textContent();
  const opName = text?.replace(dashboardKpis.titlePrefix, '').trim();
  expect(opName).toBeTruthy();
});

// ─── CTAs ─────────────────────────────────────────────────────────────────────

Then(
  'la card {string} est affichée avec le bouton {string}',
  async ({ page }, cardTitle: string, buttonText: string) => {
    const container = page.locator(dashboardCtas.container);
    const card = container.filter({ hasText: cardTitle });
    await expect(card).toBeVisible();
    await expect(card.getByRole('button', { name: buttonText })).toBeVisible();
  },
);

Then('je suis redirigé vers le formulaire de création de site', async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(creationSite.urlPath));
});

Then('je suis redirigé vers le formulaire de création d\'un PDL', async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(creationPdl.urlPath));
});

// ─── Section "À faire" ────────────────────────────────────────────────────────

Given('la section "À faire" est affichée', async ({ page }) => {
  await expect(page.locator(dashboardTodo.container)).toBeVisible();
});

Then('le panneau de configuration du périmètre est ouvert', async ({ page }) => {
  await expect(
    page.getByRole('heading', { name: favoriteOpSelection.panelHeading }),
  ).toBeVisible();
});
