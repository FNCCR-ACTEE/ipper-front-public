import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { sitesPage } from './selectors';

/**
 * Cellule « nom » d'un site dans le tableau : un clic sur la ligne ouvre le site.
 */
export function siteNameCell(page: Page, siteNom: string): Locator {
  return page.getByRole('cell', { name: siteNom, exact: true });
}

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Sélectionne un filtre du header de la page Sites (« Tous mes sites »,
 * « Sites non localisés » ou une vue). Le libellé de l'option est suivi du nombre de sites.
 */
export async function selectSitesFilter(page: Page, label: string): Promise<void> {
  await page.locator(sitesPage.filterSelect).getByRole('button').click();
  await page
    .getByRole('option', { name: new RegExp(`^${escapeRegExp(label)}(?: \\(|$)`) })
    .click();
}

/**
 * Saisit une recherche dans le header de la page Sites. Le champ est replié derrière
 * le bouton loupe tant qu'aucune recherche n'est saisie.
 */
export async function searchSites(page: Page, value: string): Promise<void> {
  const field = page.getByRole('searchbox', { name: sitesPage.searchField });
  if (!(await field.isVisible())) {
    await page.getByRole('button', { name: sitesPage.searchButton, exact: true }).click();
  }
  await field.fill(value);
}

/**
 * Clique sur la ligne d'un site dans le tableau, après l'avoir recherché (le tableau est
 * virtualisé : un site hors écran n'est pas rendu).
 * Les sites non-localisés ne sont listés que sous le filtre « Sites non localisés ».
 */
export async function clickSiteInSitesTable(page: Page, siteNom: string): Promise<void> {
  const siteBtn = siteNameCell(page, siteNom);
  const noResult = page.getByRole('heading', { name: sitesPage.noResultHeading });

  await searchSites(page, siteNom);
  // Attend un état stable : le site trouvé, ou aucun résultat parmi les sites localisés
  await expect(siteBtn.or(noResult)).toBeVisible();

  if (await noResult.isVisible()) {
    await selectSitesFilter(page, sitesPage.notLocatedSitesFilter);
    await searchSites(page, siteNom);
  }
  await expect(siteBtn).toBeVisible();
  await siteBtn.click();
}
