import { createBdd } from 'playwright-bdd';
import type { Locator, Page } from '@playwright/test';
import { ERROR_MESSAGES } from '@shared/tools/error-messages';
import { test, expect } from '../support/fixtures';
import { siteStatut, sitesPage } from '../support/selectors';
import {
  clickSiteInSitesTable,
  searchSites,
  selectSitesFilter,
  siteNameCell,
} from '../support/sites-table.helpers';

const { Given, When, Then } = createBdd(test);

const NUMBER_COLUMNS = ['Surface', 'Consommation'];
const EDIT_TABLE_LABEL = 'Tableau des sites en mode Édition';

// ─── Filtres et onglets du header ────────────────────────────────────────────

When('je sélectionne le filtre {string} des sites', async ({ page }, label: string) => {
  await selectSitesFilter(page, label);
});

When(
  "je sélectionne l'onglet {string} de la page Sites",
  async ({ page }, tabName: string) => {
    await page.getByRole('button', { name: tabName, exact: true }).click();
  },
);

// ─── Navigation & clic ───────────────────────────────────────────────────────

When('je clique sur le site {string}', async ({ page }, nom: string) => {
  await clickSiteInSitesTable(page, nom);
});

// ─── Drawer ───────────────────────────────────────────────────────────────────

Then('le drawer de détails du site est affiché', async ({ page }) => {
  await expect(
    page.getByRole('region', { name: siteStatut.ficheSiteRegion }),
  ).toBeVisible();
});

Then("le drawer de détails du site n'est plus affiché", async ({ page }) => {
  await expect(
    page.getByRole('region', { name: siteStatut.ficheSiteRegion }),
  ).not.toBeVisible();
});

When('je ferme le drawer du site', async ({ page }) => {
  await page
    .getByRole('button', { name: siteStatut.drawerCloseButton, exact: true })
    .click();
});

// ─── Recherche ────────────────────────────────────────────────────────────────

const searchField = (page: Page) =>
  page.getByRole('searchbox', { name: sitesPage.searchField });

When(
  'je saisis {string} dans le champ de recherche des sites',
  async ({ page }, value: string) => {
    await searchSites(page, value);
  },
);

When('je vide le champ de recherche des sites', async ({ page }) => {
  await searchField(page).clear();
});

Then('le tableau des sites affiche exactement 1 résultat e2e', async ({ page }) => {
  const e2eCells = page.getByRole('cell', { name: /^e2e-sites-/ });
  await expect(e2eCells).toHaveCount(1);
});

Then('tous les sites e2e sont affichés dans le tableau', async ({ page }) => {
  await expect(
    siteNameCell(page, 'e2e-sites-alpha'),
  ).toBeVisible();
  await expect(
    siteNameCell(page, 'e2e-sites-beta'),
  ).toBeVisible();
  await expect(
    siteNameCell(page, 'e2e-sites-gamma'),
  ).toBeVisible();
});

Then(
  'le message {string} est affiché dans la page sites',
  async ({ page }, message: string) => {
    await expect(page.getByRole('heading', { name: message })).toBeVisible();
  },
);

// ─── Visibilité dans le tableau ───────────────────────────────────────────────

Then(
  'le site {string} est affiché dans le tableau des sites',
  async ({ page }, nom: string) => {
    await expect(
      siteNameCell(page, nom),
    ).toBeVisible();
  },
);

Then(
  "le site {string} n'est pas affiché dans le tableau des sites",
  async ({ page }, nom: string) => {
    await expect(
      siteNameCell(page, nom),
    ).not.toBeVisible();
  },
);

// ─── Ligne de filtres ─────────────────────────────────────────────────────────

const filtersBar = (page: Page) =>
  page.getByRole('region', { name: sitesPage.filtersBar });
const filterButton = (page: Page) =>
  page.getByRole('button', { name: sitesPage.filterButton, exact: true });
const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Bouton d'un filtre de la ligne : son nom commence par le libellé (suivi du badge). */
const barFilterButton = (page: Page, label: string) =>
  filtersBar(page).getByRole('button', { name: new RegExp(`^${escapeRegExp(label)}`) });

async function openBarFilter(page: Page, label: string): Promise<void> {
  await barFilterButton(page, label).click();
}

/** Referme la liste ou le panneau ouvert d'un filtre. */
async function closeBarFilter(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
}

When("j'affiche la ligne de filtres des sites", async ({ page }) => {
  await filterButton(page).click();
  await expect(filtersBar(page)).toBeVisible();
});

When('je ferme la ligne de filtres des sites', async ({ page }) => {
  await filtersBar(page)
    .getByRole('button', { name: sitesPage.closeFiltersBarButton, exact: true })
    .click();
});

When('je masque la ligne de filtres des sites avec « Filtrer »', async ({ page }) => {
  await filterButton(page).click();
});

Then('la ligne de filtres des sites est affichée', async ({ page }) => {
  await expect(filtersBar(page)).toBeVisible();
});

Then("la ligne de filtres des sites n'est pas affichée", async ({ page }) => {
  await expect(filtersBar(page)).toHaveCount(0);
});

When(
  'je coche {string} dans le filtre {string} des sites',
  async ({ page }, valeur: string, filtre: string) => {
    await openBarFilter(page, filtre);
    await filtersBar(page)
      .getByRole('option')
      .filter({ hasText: new RegExp(`^\\s*${escapeRegExp(valeur)}\\s*$`) })
      .click();
    await closeBarFilter(page);
  },
);

When(
  'je saisis {string} comme surface minimale dans les filtres',
  async ({ page }, value: string) => {
    await openBarFilter(page, sitesPage.surfaceFilter);
    await filtersBar(page).getByLabel('Surface minimale', { exact: true }).fill(value);
    await closeBarFilter(page);
  },
);

When(
  'je saisis {string} comme surface maximale dans les filtres',
  async ({ page }, value: string) => {
    await openBarFilter(page, sitesPage.surfaceFilter);
    await filtersBar(page).getByLabel('Surface maximale', { exact: true }).fill(value);
    await closeBarFilter(page);
  },
);

When("j'efface tous les filtres des sites", async ({ page }) => {
  await filtersBar(page)
    .getByRole('button', { name: sitesPage.clearFiltersButton, exact: true })
    .click();
});

Then(
  'le filtre {string} des sites indique {int} valeur(s) cochée(s)',
  async ({ page }, filtre: string, count: number) => {
    await expect(barFilterButton(page, filtre).locator('actee-badge')).toHaveText(
      String(count),
    );
  },
);

Then(
  'la ligne de filtres des sites affiche {int} résultat(s)',
  async ({ page }, count: number) => {
    await expect(filtersBar(page).getByRole('status')).toHaveText(`${count} résultats`);
  },
);

// Le bouton « Filtrer » passe en état actif quand des filtres sont appliqués
Then('le bouton Filtrer des sites est actif', async ({ page }) => {
  await expect(filterButton(page)).toHaveClass(/has-active-filters/);
});

Then("le bouton Filtrer des sites n'est pas actif", async ({ page }) => {
  await expect(filterButton(page)).not.toHaveClass(/has-active-filters/);
});

async function selectFromListbox(page: Page, value: string): Promise<void> {
  // Échappe les métacaractères (ex. les parenthèses d'un label « Commune (CP) »).
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const option = page
    .getByRole('option')
    .filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`) })
    .and(page.locator(':not([disabled])'));
  await option.click();
  await page
    .locator('.actee-select-input__backdrop')
    .click({ timeout: 3000 })
    .catch(() => {});
}

// ─── Tri ──────────────────────────────────────────────────────────────────────

When("j'ouvre le panneau de tri des sites", async ({ page }) => {
  await page.getByRole('button', { name: /Trier/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

When('je valide le tri des sites', async ({ page }) => {
  const dialog = page.getByRole('dialog');
  const applyBtn = dialog.getByRole('button', { name: 'Appliquer' });
  await expect(applyBtn).toBeEnabled();
  await applyBtn.click();
  await expect(dialog).not.toBeVisible();
});

When('je réinitialise le tri des sites', async ({ page }) => {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Effacer tout' }).click();
  const applyBtn = dialog.getByRole('button', { name: 'Appliquer' });
  await expect(applyBtn).toBeEnabled();
  await applyBtn.click();
  await expect(dialog).not.toBeVisible();
});

function getSortDirection(category: string, order: 'croissant' | 'décroissant'): string {
  const isNumber = NUMBER_COLUMNS.includes(category);
  if (order === 'croissant') return isNumber ? 'Ordre croissant' : 'de A à Z';
  return isNumber ? 'Ordre décroissant' : 'de Z à A';
}

async function addSortCondition(
  page: Page,
  category: string,
  direction: string,
): Promise<void> {
  const dialog = page.getByRole('dialog');
  const rows = dialog.locator('.sort-row');

  const rowCountBefore = await rows.count();
  await dialog.getByRole('button', { name: 'Ajouter un tri' }).click();

  const newRow = rows.nth(rowCountBefore);
  await newRow.waitFor();

  await newRow.locator('actee-select-input[placeholder="Catégorie"]').click();
  await selectFromListbox(page, category);

  await newRow.locator('actee-select-input[placeholder="Direction"]').click();
  await selectFromListbox(page, direction);
}

When('je trie par {string} en ordre croissant', async ({ page }, category: string) => {
  await addSortCondition(page, category, getSortDirection(category, 'croissant'));
});

When('je trie par {string} en ordre décroissant', async ({ page }, category: string) => {
  await addSortCondition(page, category, getSortDirection(category, 'décroissant'));
});

// ─── Badge tri ────────────────────────────────────────────────────────────────

Then('le bouton de tri des sites affiche un badge actif', async ({ page }) => {
  await expect(
    page.getByRole('button', { name: /Trier/ }).locator('actee-badge'),
  ).toBeVisible();
});

Then("le bouton de tri des sites n'affiche pas de badge", async ({ page }) => {
  await expect(
    page.getByRole('button', { name: /Trier/ }).locator('actee-badge'),
  ).not.toBeVisible();
});

// ─── Ordre des sites dans le tableau ─────────────────────────────────────────

Then(
  'le site {string} apparaît avant {string} dans le tableau',
  async ({ page }, siteA: string, siteB: string) => {
    const btnA = siteNameCell(page, siteA);
    const btnB = siteNameCell(page, siteB);

    await expect(btnA).toBeVisible();
    await expect(btnB).toBeVisible();

    const indexA = await btnA.evaluate((el) => {
      const row = el.closest('tr');
      if (!row || !row.parentElement) return -1;
      return Array.from(row.parentElement.children).indexOf(row);
    });

    const indexB = await btnB.evaluate((el) => {
      const row = el.closest('tr');
      if (!row || !row.parentElement) return -1;
      return Array.from(row.parentElement.children).indexOf(row);
    });

    expect(indexA).toBeLessThan(indexB);
  },
);

// ─── Mode Lecture / Édition ──────────────────────────────────────────────────

const editButton = (page: Page) =>
  page.getByRole('button', { name: sitesPage.editButton, exact: true });
const exitEditButton = (page: Page) =>
  page.getByRole('button', { name: sitesPage.exitEditButton, exact: true });

Given("je n'ai pas le droit d'écriture sur les sites", async ({ page }) => {
  await page.route('**/api/v1/user-permissions/mine', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    for (const modules of Object.values<Record<string, string[]>>(body.permissions)) {
      if (modules['sitesBatiments']) {
        modules['sitesBatiments'] = modules['sitesBatiments'].filter(
          (action) => action !== 'write',
        );
      }
    }
    await route.fulfill({ response, json: body });
  });
  await page.reload();
  await expect(editButton(page)).toBeVisible();
});

// « Modifier » passe en Édition, « Terminer » repasse en Lecture.
When('je passe le tableau des sites en mode {string}', async ({ page }, mode: string) => {
  const button = mode === 'Édition' ? editButton(page) : exitEditButton(page);
  await button.click();
});

Then(
  'le mode {string} du tableau des sites est sélectionné',
  async ({ page }, mode: string) => {
    const isEdition = mode === 'Édition';
    await expect(isEdition ? exitEditButton(page) : editButton(page)).toBeVisible();
    await expect(isEdition ? editButton(page) : exitEditButton(page)).toHaveCount(0);
  },
);

Then('le bouton "Modifier" du tableau des sites est actif', async ({ page }) => {
  await expect(editButton(page)).toBeEnabled();
});

Then(
  'le bouton "Modifier" du tableau des sites est désactivé avec l\'infobulle {string}',
  async ({ page }, message: string) => {
    await expect(editButton(page)).toBeDisabled();
    // Un bouton désactivé ne reçoit pas le survol : l'infobulle est portée par son conteneur
    await editButton(page).locator('..').hover();
    await expect(page.getByRole('tooltip')).toContainText(message);
  },
);

const EDIT_BANNER_TEXT = 'Vous êtes en mode Édition.';

Then('le bandeau du mode Édition est affiché', async ({ page }) => {
  await expect(page.getByText(EDIT_BANNER_TEXT)).toBeVisible();
});

Then("le bandeau du mode Édition n'est pas affiché", async ({ page }) => {
  await expect(page.getByText(EDIT_BANNER_TEXT)).toHaveCount(0);
});

Then("l'indicateur de sauvegarde affiche {string}", async ({ page }, message: string) => {
  await expect(page.locator('ipper-save-state-indicator')).toHaveText(message);
});

// ─── Colonnes du mode Édition ─────────────────────────────────────────────────

const editTable = (page: Page) => page.getByRole('table', { name: EDIT_TABLE_LABEL });

Then(
  'le tableau des sites en mode Édition affiche les colonnes {string}, {string} et {string}',
  async ({ page }, first: string, second: string, third: string) => {
    for (const column of [first, second, third]) {
      await expect(
        editTable(page).getByRole('columnheader', { name: column }),
      ).toBeVisible();
    }
  },
);

Then(
  'le site {string} est déplié avec {int} bâtiment(s) dans le tableau des sites en mode Édition',
  async ({ page }, nom: string, batimentsCount: number) => {
    const rows = editTable(page).locator('tbody tr');
    await expect(rows).toHaveCount(1 + batimentsCount);
    await expect(rows.first().getByRole('textbox', { name: 'Nom du site' })).toHaveValue(
      nom,
    );
  },
);

// ─── Vérification d'un site en mode Édition ──────────────────────────────────

When(
  'je choisis "Vérifier ce site" pour le site {string} du tableau des sites en mode Édition',
  async ({ page }, nom: string) => {
    await editTable(page)
      .getByRole('button', { name: `Vérification du site ${nom}`, exact: true })
      .click();
    await page.getByRole('menuitem', { name: 'Vérifier ce site', exact: true }).click();
  },
);

Then(
  'le site {string} est vérifié dans le tableau des sites en mode Édition',
  async ({ page }, nom: string) => {
    await expect(
      editTable(page).getByRole('button', { name: `Vérification du site ${nom}` }),
    ).toHaveCount(0);
    await expect(
      editTable(page)
        .locator('tbody tr')
        .first()
        .locator(`img[src*="${siteStatut.tableIconVerified}"]`),
    ).toBeVisible();
  },
);

// ─── Suppression en masse en mode Édition ────────────────────────────────────

const deleteRibbon = (page: Page) =>
  page.getByRole('region', { name: 'Suppression des sites sélectionnés' });

When(
  'je coche le site {string} du tableau des sites en mode Édition',
  async ({ page }, nom: string) => {
    await editTable(page)
      .getByRole('checkbox', { name: `Sélectionner le site ${nom} pour suppression` })
      .check();
  },
);

Then('le ruban de suppression affiche {string}', async ({ page }, texte: string) => {
  await expect(deleteRibbon(page)).toContainText(texte);
});

When('je confirme la suppression depuis le ruban', async ({ page }) => {
  await deleteRibbon(page)
    .getByRole('button', { name: 'Confirmer la suppression', exact: true })
    .click();
});

When(
  'je clique sur {string} dans la popin {string}',
  async ({ page }, bouton: string, titre: string) => {
    await page
      .getByRole('dialog')
      .filter({ has: page.getByRole('heading', { name: titre }) })
      .getByRole('button', { name: bouton, exact: true })
      .click();
  },
);

Then('la notification {string} est affichée', async ({ page }, texte: string) => {
  await expect(page.locator('actee-notification.shown')).toContainText(texte);
});

Then(
  "le site {string} n'est plus affiché dans le tableau des sites en mode Édition",
  async ({ page }, nom: string) => {
    await expect(
      editTable(page).getByRole('checkbox', {
        name: `Sélectionner le site ${nom} pour suppression`,
      }),
    ).toHaveCount(0);
  },
);

// ─── Cellules éditables ──────────────────────────────────────────────────────

const batimentRow = (page: Page, batimentIndex = 0) =>
  editTable(page)
    .locator('tbody tr')
    .filter({ has: page.getByRole('textbox', { name: 'Nom du bâtiment', exact: true }) })
    .nth(batimentIndex);

const editCell = (page: Page, label: string, batimentIndex = 0) =>
  batimentRow(page, batimentIndex).getByRole('textbox', { name: label, exact: true });

const expectCellError = async (cell: Locator, code: string) => {
  await expect(cell).toHaveAttribute('aria-invalid', 'true');
  await expect(cell).toHaveAccessibleDescription(ERROR_MESSAGES[code].message);
};

When(
  'je saisis {string} dans la cellule {string} du tableau des sites en mode Édition',
  async ({ page }, value: string, label: string) => {
    await editCell(page, label).fill(value);
  },
);

When(
  'je saisis {string} dans la cellule {string} du {int}e bâtiment du tableau des sites en mode Édition',
  async ({ page }, value: string, label: string, batimentIndex: number) => {
    await editCell(page, label, batimentIndex - 1).fill(value);
  },
);

When(
  'je quitte la cellule {string} du tableau des sites en mode Édition',
  async ({ page }, label: string) => {
    await editCell(page, label).press('Tab');
  },
);

When(
  'je quitte la cellule {string} du {int}e bâtiment du tableau des sites en mode Édition',
  async ({ page }, label: string, batimentIndex: number) => {
    await editCell(page, label, batimentIndex - 1).press('Tab');
  },
);

Then(
  'la cellule {string} du tableau des sites en mode Édition contient {string}',
  async ({ page }, label: string, value: string) => {
    await expect(editCell(page, label)).toHaveValue(value);
  },
);

Then(
  "la cellule {string} du tableau des sites en mode Édition affiche l'erreur {string}",
  async ({ page }, label: string, code: string) => {
    await expectCellError(editCell(page, label), code);
  },
);

Then(
  "la cellule {string} du {int}e bâtiment du tableau des sites en mode Édition affiche l'erreur {string}",
  async ({ page }, label: string, batimentIndex: number, code: string) => {
    await expectCellError(editCell(page, label, batimentIndex - 1), code);
  },
);

Then(
  'la cellule {string} du tableau des sites en mode Édition est modifiable',
  async ({ page }, label: string) => {
    await expect(editCell(page, label)).toBeEditable();
  },
);

Then(
  "la cellule {string} du tableau des sites en mode Édition n'est pas modifiable",
  async ({ page }, label: string) => {
    await expect(editCell(page, label)).toHaveCount(0);
  },
);

Then(
  'la raison sociale à côté de la cellule {string} du tableau des sites en mode Édition est renseignée',
  async ({ page }, label: string) => {
    const raisonSociale = editCell(page, label).locator(
      'xpath=ancestor::td/following-sibling::td[1]',
    );
    await expect(raisonSociale).not.toHaveText('-');
    await expect(raisonSociale).not.toBeEmpty();
  },
);

const selectCell = (page: Page, label: string) =>
  batimentRow(page).getByRole('button', { name: label });

When(
  'je choisis {string} dans la cellule {string} du tableau des sites en mode Édition',
  async ({ page }, option: string, label: string) => {
    await selectCell(page, label).click();
    await page.getByRole('option', { name: option, exact: true }).click();
  },
);

Then(
  'la cellule {string} du tableau des sites en mode Édition affiche {string}',
  async ({ page }, label: string, value: string) => {
    await expect(selectCell(page, label)).toHaveAccessibleName(`${label} ${value}`);
  },
);

Then(
  'le niveau HPE du site dans le tableau des sites en mode Édition est {string}',
  async ({ page }, value: string) => {
    await expect(
      editTable(page).locator('tbody tr').first().locator('ipper-hpe-cell'),
    ).toHaveText(value);
  },
);

Then(
  'le focus est sur la cellule {string} du tableau des sites en mode Édition',
  async ({ page }, label: string) => {
    await expect(editCell(page, label)).toBeFocused();
  },
);

Then(
  'la popin {string} signale une erreur sur le champ {string}',
  async ({ page }, titre: string, champ: string) => {
    const dialog = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('heading', { name: titre }) });
    await expect(dialog.locator('strong')).toHaveText(champ);
  },
);

Then(
  'le nombre de résultats du tableau des sites est {int}',
  async ({ page }, count: number) => {
    // Le nombre de sites affichés est donné dans le titre : « Sites (N) »
    await expect(
      page.getByRole('heading', { level: 1, name: new RegExp(`^${sitesPage.heading}`) }),
    ).toContainText(`(${count})`);
  },
);
