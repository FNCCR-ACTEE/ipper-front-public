import { createBdd } from 'playwright-bdd';
import { test, expect } from '../support/fixtures';
import { siteNameCell } from '../support/sites-table.helpers';
import { sitesPage, identiteSite, identiteBatiment, siteStatut, ficheSiteEdition, batimentListIdentite } from '../support/selectors';
const { Given, When, Then } = createBdd(test);

// ─── When ─────────────────────────────────────────────────────────────────────

When(
  'je clique sur un site au statut {string} dans le tableau',
  async ({ page, sharedState }, statut: string) => {
    const iconSrcMap: Record<string, string> = {
      'non vérifié': siteStatut.tableIconPending,
      vérifié: siteStatut.tableIconVerified,
      'données manquantes': siteStatut.tableIconMissing,
    };
    const iconSrc = iconSrcMap[statut];
    if (!iconSrc) throw new Error(`Statut inconnu : "${statut}"`);

    await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();

    const row = page
      .getByLabel(sitesPage.tableBodyRows, { exact: true })
      .locator('tbody')
      .getByRole('row')
      .filter({ has: page.locator(`img[src*="${iconSrc}"]`) })
      .first();
    await expect(row).toBeVisible();

    sharedState.siteName = ((await row.locator('.select-site').textContent()) ?? '').trim();

    await row.locator('.select-site').click();
    await expect(page).toHaveURL(new RegExp(identiteSite.urlPath));
  },
);

When('je retourne au tableau des sites en fermant le drawer', async ({ page }) => {
  // Le drawer occupe 80% de la largeur à droite ; le backdrop n'est visible qu'à gauche.
  // On utilise le bouton "Fermer" de la top bar du drawer, toujours accessible et cliquable.
  await page.locator('actee-drawer-top-bar').getByRole('button', { name: siteStatut.drawerCloseButton }).click();
  await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();
});

When('je clique sur le statut {string}', async ({ page }, statut: string) => {
  const selectorMap: Record<string, string> = {
    Vérifié: siteStatut.buttonVerifie,
    Brouillon: siteStatut.buttonBrouillon,
  };
  const selector = selectorMap[statut];
  if (!selector) throw new Error(`Statut inconnu : "${statut}"`);

  const btn = page.locator(selector);
  await expect(btn).toBeVisible();
  await expect(btn).toBeInViewport();
  // force: true car le bouton peut être disabled (ex : Brouillon sur un site vérifié).
  // L'assertion Then vérifie que l'état ne change pas.
  await btn.click({ force: true });
});

When('je modifie un champ de la fiche site', async ({ page }) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });

  // Entrer en mode édition
  await ficheSite.getByRole('button', { name: 'Modifier' }).click();

  // Modifier le nom du site
  const nomInput = ficheSite.locator('actee-input').first().locator('input');
  await nomInput.scrollIntoViewIfNeeded();
  await nomInput.fill(`Update test`);

  // Sauvegarder
  await ficheSite.getByRole('button', { name: 'Sauvegarder' }).click();
  await expect(page.getByText(siteStatut.modificationSuccessMessage)).toBeVisible();
});

// ─── Then ─────────────────────────────────────────────────────────────────────

Then('le statut de la fiche site est {string}', async ({ page }, statut: string) => {
  const selectorMap: Record<string, string> = {
    Brouillon: siteStatut.activeBrouillon,
    Vérifié: siteStatut.activeVerifie,
  };
  const selector = selectorMap[statut];
  if (!selector) throw new Error(`Statut inconnu : "${statut}"`);
  await expect(page.locator(selector)).toBeVisible();
});

Then('le statut de la fiche site bascule sur {string}', async ({ page }, statut: string) => {
  const selectorMap: Record<string, string> = {
    Brouillon: siteStatut.activeBrouillon,
    Vérifié: siteStatut.activeVerifie,
  };
  const selector = selectorMap[statut];
  if (!selector) throw new Error(`Statut inconnu : "${statut}"`);
  await expect(page.locator(selector)).toBeVisible();
});

Then('le statut de la fiche site reste {string}', async ({ page }, statut: string) => {
  const selectorMap: Record<string, string> = {
    Brouillon: siteStatut.activeBrouillon,
    Vérifié: siteStatut.activeVerifie,
  };
  const selector = selectorMap[statut];
  if (!selector) throw new Error(`Statut inconnu : "${statut}"`);
  await expect(page.locator(selector)).toBeVisible();
});

Then('la popin {string} est affichée', async ({ page }, titre: string) => {
  await expect(page.getByRole('dialog').getByRole('heading', { name: titre })).toBeVisible();
});

Then(
  'le statut "Vérifié" est affiché dans le tableau des sites pour ce site',
  async ({ page, sharedState }) => {
    await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();

    const siteRow = page
      .getByLabel(sitesPage.tableBodyRows, { exact: true })
      .locator('tbody')
      .getByRole('row')
      .filter({
        has: siteNameCell(page, sharedState.siteName!),
      })
      .first();

    await expect(
      siteRow.locator(`img[src*="${siteStatut.tableIconVerified}"]`),
    ).toBeVisible();
  },
);

// ─── Édition de la fiche site ─────────────────────────────────────────────────

Given('je note le nom actuel du site', async ({ page, sharedState }) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  // En mode lecture, actee-input rend un <span class="actee-input__readonly-value"> au lieu d'un <input>
  const nomReadonly = ficheSite.locator('actee-input').first().locator('.actee-input__readonly-value');
  sharedState.siteNomInitial = (await nomReadonly.textContent())?.trim() ?? '';
});

When('je clique sur {string} sur la fiche site', async ({ page }, action: string) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  await ficheSite.getByRole('button', { name: action }).click();
});

When('je modifie le nom du site avec {string}', async ({ page }, nom: string) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  const nomInput = ficheSite.locator('actee-input').first().locator('input');
  await nomInput.fill(nom);
});

When('je saisis un nom de site trop long', async ({ page }) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  const nomInput = ficheSite.locator('actee-input').first().locator('input');
  await nomInput.fill(ficheSiteEdition.nomTropLong);
});

When('je saisis un nom de site avec des caractères spéciaux interdits', async ({ page }) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  const nomInput = ficheSite.locator('actee-input').first().locator('input');
  await nomInput.fill(ficheSiteEdition.nomCaracteresInterdits);
});

Then('le bouton {string} est visible sur la fiche site', async ({ page }, bouton: string) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  await expect(ficheSite.getByRole('button', { name: bouton })).toBeVisible();
});

Then("le bouton {string} n'est pas visible sur la fiche site", async ({ page }, bouton: string) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  await expect(ficheSite.getByRole('button', { name: bouton })).not.toBeVisible();
});

Then('le mode édition de la fiche site est désactivé', async ({ page }) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  await expect(ficheSite.getByRole('button', { name: 'Modifier' })).toBeVisible();
});

Then('le nom du site est identique à la valeur initiale notée', async ({ page, sharedState }) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  // Après annulation, le formulaire repasse en lecture : actee-input rend un <span> au lieu d'un <input>
  const nomReadonly = ficheSite.locator('actee-input').first().locator('.actee-input__readonly-value');
  await expect(nomReadonly).toHaveText(sharedState.siteNomInitial ?? '');
});

Then('un message d\'erreur de validation est affiché sur la fiche site', async ({ page }) => {
  const ficheSite = page.getByRole('region', { name: siteStatut.ficheSiteRegion });
  await expect(ficheSite.locator(ficheSiteEdition.errorMessage)).toBeVisible();
});

// ─── Bâtiments du site ────────────────────────────────────────────────────────

Then('la liste des bâtiments du site est affichée', async ({ page }) => {
  await expect(
    page.locator('ipper-batiment-list-card').locator(batimentListIdentite.card).first(),
  ).toBeVisible();
});

When('je clique sur le premier bâtiment de la liste', async ({ page }) => {
  await page.locator('ipper-batiment-list-card').locator(batimentListIdentite.card).first().click();
});

Then("je suis redirigé vers la fiche d'identité du bâtiment", async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(identiteBatiment.urlPath));
});
