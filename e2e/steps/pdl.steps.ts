import type { Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import * as fs from 'fs';
import { test, expect } from '../support/fixtures';
import { pdlPage, creationPdl, pdlFilters } from '../support/selectors';
import { ERROR_MESSAGES } from '@shared/tools/error-messages';
import { TEST_DATA_PATH, type CreationPdlTestData } from '../features/creation-pdl/creation-pdl.paths';
import {
  TEST_DATA_PATH as TABLEAU_PDL_DATA_PATH,
  type TableauPdlTestData,
} from '../features/tableau-pdl/tableau-pdl.paths';
import {
  TEST_DATA_PATH as EDITION_PDL_DATA_PATH,
  type EditionPdlTestData,
} from '../features/edition-pdl/edition-pdl.paths';

function appendTestData(pdlId: string): void {
  let data: CreationPdlTestData = { siteId: '', pdls: [], existingPdl: { pdlId: '', pdlIdentifier: '', energyType: '' } };
  if (fs.existsSync(TEST_DATA_PATH)) {
    data = JSON.parse(fs.readFileSync(TEST_DATA_PATH, 'utf-8')) as CreationPdlTestData;
  }
  data.pdls.push({ pdlId });
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(data, null, 2));
}

const { Given, When, Then } = createBdd(test);

async function searchPdls(page: Page, value: string): Promise<void> {
  const input = page.getByLabel(pdlPage.searchInput);
  if (!(await input.isVisible())) {
    await page.getByRole('button', { name: pdlPage.searchButton }).click();
  }
  await input.fill(value);
}

const filtersBar = (page: Page) => page.getByRole('region', { name: pdlFilters.filtersBar });
const filterButton = (page: Page, label: string) =>
  filtersBar(page).getByRole('button', { name: new RegExp(`^${label}`) });

function randomAlphaNumeric(length: number): string {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join('');
}

// Identifiant PDL généré dynamiquement, partagé entre les scénarios du même worker.
let createdPdlIdentifiant: string | null = null;

function resolveIdentifiant(sharedState: { pdlIdentifiant?: string }): string {
  const id = sharedState.pdlIdentifiant ?? createdPdlIdentifiant;
  if (typeof id !== 'string') {
    throw new Error('Identifiant PDL non disponible : exécutez d\'abord le step "je génère un identifiant PDL valide"');
  }
  return id;
}

// --- Création PDL ---

When(
  'je clique sur le bouton {string}',
  async ({ page }, buttonText: string) => {
    await page.getByRole('button').and(page.getByLabel(buttonText)).click();
  },
);

When(
  "je choisis {string} en type d'énergie",
  async ({ page }, energyLabel: string) => {
    await page
      .getByLabel(creationPdl.energyCardAriaLabel(energyLabel))
      .click();
  },
);

When(
  "je choisis le type d'énergie du PDL sauvegardé",
  async ({ page, sharedState }) => {
    const energyType = sharedState.existingPdlEnergyType;
    if (!energyType) {
      throw new Error('Type d\'énergie non disponible : exécutez d\'abord le step "je sauvegarde le premier numéro de PDL du tableau"');
    }
    await page
      .getByLabel(creationPdl.energyCardAriaLabel(energyType))
      .click();
  },
);

When(
  "je rentre un identifiant PDL valide",
  async({page}) => {
    const input = page.getByRole('textbox', {name: creationPdl.identifiantPdl});
    await input.scrollIntoViewIfNeeded();
    await input.fill(randomAlphaNumeric(14));
  },
)

When(
  'je génère un identifiant PDL valide et le saisis dans le champ {string}',
  async ({ page, sharedState }, fieldLabel: string) => {
    const identifiant = randomAlphaNumeric(14);
    sharedState.pdlIdentifiant = identifiant;
    createdPdlIdentifiant = identifiant;
    const fieldContainer = page.locator('actee-form-field').filter({ hasText: fieldLabel });
    const input = fieldContainer.locator('input').first();
    await input.scrollIntoViewIfNeeded();
    await input.click();
    await input.fill(identifiant);
    await page.keyboard.press('Tab');
  },
)

When('je clique sur Suivant', async ({ page }) => {
  const btn = page.getByRole('button', { name: creationPdl.buttonSuivant });
  await expect(btn).toBeVisible();
  await expect(btn).toBeEnabled();
  await btn.click();
});

When('je déplie les champs facultatifs', async ({ page }) => {
  const header = page.getByRole('heading', { name: creationPdl.accordeonChampsFacultatifsTitle, exact: true });
  await header.scrollIntoViewIfNeeded();
  await header.click();
  // Attendre que le champ identifiant soit visible
  // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
  // Après fix, revenir à getByLabel('Identifiant interne')
  const input = page.getByRole('textbox', { name: creationPdl.identifiantInterneLabel });
  await expect(input).toBeVisible();
});

When(
  "j'ajoute un timestamp dans le champ identifiant interne et le garde en mémoire",
  async ({ page, sharedState }) => {
    const timestamp = `e2e-${Date.now()}`;
    sharedState.pdlTimestamp = timestamp;
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, revenir à getByLabel('Identifiant interne')
    const input = page.getByRole('textbox', { name: creationPdl.identifiantInterneLabel });
    await input.scrollIntoViewIfNeeded();
    await input.fill(timestamp);
  },
);

// TODO JDD: il manque un jeu de données E2E dédié avec un site connu (ex. "Commissariat"). Revenir à 'je sélectionne le site {string}' après mise en place du JDD.
When(
  'je sélectionne le premier site disponible',
  async ({ page }) => {
    // TODO a11y: ajouter aria-label="Sélection du site de rattachement" sur le <table> dans le template du composant.
    // Après ajout, remplacer .pdl-select-site-table par getByLabel('Sélection du site de rattachement')
    const firstRadio = page
      .locator(creationPdl.selectSiteTable)
      .locator('tbody')
      .getByRole('row')
      .first()
      .getByRole('radio');
    await firstRadio.click();
  },
);

// TODO a11y: exact: true nécessaire car le panneau ipper-favorite-op-selection (hors écran via CSS) contient un bouton "Valider le périmètre".
// Fix requis dans le template : ajouter [attr.aria-hidden]="!isPanelOpen" et [attr.inert]="!isPanelOpen || null" sur le panneau ipper-favorite-op-selection.
// Après fix, exact: true ne sera plus nécessaire.
When('je clique sur Valider', async ({ page }) => {
  const btn = page.getByRole('button', { name: creationPdl.buttonValider, exact: true });
  await btn.scrollIntoViewIfNeeded();

  const responsePromise = page.waitForResponse(
    resp => resp.url().includes('/api/v1/pdls') && resp.request().method() === 'POST',
    { timeout: 10_000 },
  ).catch(() => null);

  await btn.click();

  const response = await responsePromise;
  if (response?.ok()) {
    const data = await response.json() as { id?: string };
    if (data.id) appendTestData(data.id);
  }
});

When('je clique sur Retour au tableau des points de livraison', async ({ page }) => {
  const link = page.getByRole('button', { name: creationPdl.continueToPdlLinkText });
  await link.scrollIntoViewIfNeeded();
  await link.click();
});

Then('je suis sur le tableau des PDL', async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(pdlPage.urlPath));
  await expect(page.getByLabel(pdlPage.dataTable, { exact: true })).toBeVisible();
});

When(
  'je sauvegarde le premier numéro de PDL du tableau',
  async ({ sharedState }) => {
    const data = JSON.parse(
      fs.readFileSync(TEST_DATA_PATH, 'utf-8'),
    ) as CreationPdlTestData;
    sharedState.existingPdlIdentifiant = data.existingPdl.pdlIdentifier;
    sharedState.existingPdlEnergyType = data.existingPdl.energyType;
  },
);

When(
  'je saisis le numéro de PDL sauvegardé dans le champ {string}',
  async ({ page, sharedState }, fieldLabel: string) => {
    const pdlNumber = sharedState.existingPdlIdentifiant!;
    const fieldContainer = page.locator('actee-form-field').filter({ hasText: fieldLabel });
    const input = fieldContainer.locator('input').first();
    await input.scrollIntoViewIfNeeded();
    await input.click();
    await input.fill(pdlNumber);
    await input.press('Tab');
  },
);

When(
  'je saisis mon timestamp dans le champ de recherche des PDL',
  async ({ page, sharedState }) => {
    const timestamp = sharedState.pdlTimestamp!;
    await searchPdls(page, timestamp);
  },
);

When(
  'je saisis mon identifiant PDL dans le champ de recherche des PDL',
  async ({ page, sharedState }) => {
    const identifiant = resolveIdentifiant(sharedState);
    await searchPdls(page, identifiant);
  },
);

Then(
  'le premier champ de la card {string} est {string}',
  async ({ page }, cardTitle: string, fieldLabel: string) => {
    // TODO a11y: actee-form-accordeon n'expose pas de role="region" ni d'aria-label.
    // Fix requis dans la lib actee. Après fix, remplacer par :
    // page.getByRole('region', { name: cardTitle })
    const card = page.locator('actee-form-accordeon').filter({ hasText: cardTitle });
    await expect(card).toBeVisible();
    // TODO a11y: actee-field-label ne génère pas d'élément <label> lié à l'input (pas de for/id).
    // Fix requis dans la lib actee. Après fix, remplacer par card.getByRole('label').first()
    const firstFieldLabel = card.locator('actee-field-label').first();
    await expect(firstFieldLabel).toContainText(fieldLabel);
  },
);

Then('je vois le message {string}', async ({ page }, message: string) => {
  await expect(page.getByText(message)).toBeVisible();
});

Then(
  'le tableau des PDL affiche exactement un résultat correspondant à mon timestamp',
  async ({ page, sharedState }) => {
    const timestamp = sharedState.pdlTimestamp!;
    await expect(page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row')).toHaveCount(1);
    await expect(
      page.getByLabel(pdlPage.dataTable).getByText(timestamp),
    ).toBeVisible();
  },
);

Then(
  'le tableau des PDL affiche exactement un résultat correspondant à mon identifiant PDL',
  async ({ page, sharedState }) => {
    const identifiant = resolveIdentifiant(sharedState);
    await expect(page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row')).toHaveCount(1);
    await expect(page.getByLabel(pdlPage.dataTable).getByText(identifiant)).toBeVisible();
  },
);

When(
  'je saisis {string} dans le champ de recherche des PDL',
  async ({ page }, value: string) => {
    await searchPdls(page, value);
  },
);

Then(
  'le tableau des PDL affiche exactement un résultat avec la valeur {string}',
  async ({ page }, value: string) => {
    await expect(
      page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row'),
    ).toHaveCount(1);
    await expect(page.getByLabel(pdlPage.dataTable).getByText(value)).toBeVisible();
  },
);

When(
  'je clique sur le PDL contenant {string} dans le tableau pour ouvrir les détails',
  async ({ page }, value: string) => {
    await page
      .getByLabel(pdlPage.tableBodyRows)
      .locator('tbody')
      .getByRole('row')
      .filter({ hasText: value })
      .click();
  },
);

Then(
  "l'identifiant PDL {string} est affiché dans la fiche du PDL",
  async ({ page }, identifier: string) => {
    await expect(page.locator(creationPdl.pdlIdentifierSelector)).toContainText(identifier);
  },
);

Then(
  "l'identifiant PDL créé est affiché dans la fiche du PDL",
  async ({ page, sharedState }) => {
    const identifiant = resolveIdentifiant(sharedState);
    await expect(page.locator(creationPdl.pdlIdentifierSelector)).toContainText(identifiant);
  },
);

// --- Édition PDL ---

When(
  'je clique sur le PDL créé dans le tableau pour ouvrir les détails',
  async ({ page, sharedState }) => {
    const identifiant = resolveIdentifiant(sharedState);
    await page
      .getByLabel(pdlPage.tableBodyRows)
      .locator('tbody')
      .getByRole('row')
      .filter({ hasText: identifiant })
      .click();
  },
);

When(
  'je clique sur le PDL dans le tableau pour ouvrir les détails',
  async ({ page, sharedState }) => {
    const timestamp = sharedState.pdlTimestamp!;
    await page
      .getByLabel(pdlPage.tableBodyRows)
      .locator('tbody')
      .getByRole('row')
      .filter({ hasText: timestamp })
      .click();
  },
);

Then('le drawer de détails du PDL est affiché', async ({ page }) => {
  const title = page.getByRole('heading', { name: creationPdl.pdlDetailsTitle, level: 1 });
  await title.scrollIntoViewIfNeeded();
  await expect(title).toBeVisible();
});

Then(
  'les informations du PDL correspondent à celles saisies lors de la création',
  async ({ page, sharedState }) => {
    const timestamp = sharedState.pdlTimestamp!;

    // TODO a11y: migration requise dans le template pdl-details-data (div.attribute-row → <dl>/<dt>/<dd>).
    // Après migration, remplacer par getByRole('term') + getByRole('definition')

    // Vérifier l'identifiant interne
    const identifiantRow = page
      .locator('.attribute-row')
      .filter({ hasText: creationPdl.pdlDetailsIdentifiantInterneLabel });
    await expect(identifiantRow.locator('.attribute-value')).toContainText(
      timestamp,
    );

    // Vérifier le type de compteur (Communicant)
    const compteurRow = page
      .locator('.attribute-row')
      .filter({ hasText: creationPdl.pdlDetailsTypeCompteurLabel });
    await expect(
      compteurRow.getByText(creationPdl.pdlDetailsCommunicantValue),
    ).toBeVisible();
  },
);

// TODO a11y: exact: true nécessaire car "Modifier" matche aussi "Modifier la répartition".
// Fix requis dans le template : ajouter aria-label="Modifier le point de livraison" sur le bouton.
// Après fix, remplacer par getByRole('button', { name: 'Modifier le point de livraison' }) sans exact: true.
When('je clique sur le bouton Modifier du PDL', async ({ page }) => {
  await page
    .getByRole('button', { name: creationPdl.pdlEditModifierButton, exact: true })
    .click();
});

When(
  "je modifie l'identifiant interne du PDL et je garde la nouvelle valeur en mémoire",
  async ({ page, sharedState }) => {
    const modifiedValue = `e2e-${Date.now()}-modified`;
    sharedState.pdlTimestampModified = modifiedValue;

    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, revenir à getByLabel('Identifiant interne')
    const input = page.getByRole('textbox', { name: creationPdl.identifiantInterneLabel });
    await input.scrollIntoViewIfNeeded();
    await input.fill(modifiedValue);
  },
);

// TODO a11y: exact: true nécessaire car "Annuler" matche aussi le bouton dans ipper-favorite-op-selection (hors écran via CSS).
// Fix requis dans le template : ajouter [attr.aria-hidden]="!isPanelOpen" et [attr.inert]="!isPanelOpen || null" sur le panneau ipper-favorite-op-selection.
// Après fix, remplacer par le step générique "je clique sur {string}".
When("j'annule les modifications du PDL", async ({ page }) => {
  await page.locator('ipper-pdl-edit').getByRole('button', { name: 'Annuler' }).click();
});

// TODO a11y: exact: true nécessaire car "Valider" matche aussi "Valider le périmètre" (panneau ipper-favorite-op-selection hors écran).
// Fix requis dans le template : ajouter [attr.aria-hidden]="!isPanelOpen" et [attr.inert]="!isPanelOpen || null" sur le panneau ipper-favorite-op-selection.
When('je sauvegarde les modifications du PDL', async ({ page }) => {
  const btn = page.getByRole('button', { name: creationPdl.pdlEditValiderButton, exact: true });
  await expect(btn).toBeVisible();
  await expect(btn).toBeEnabled();
  await btn.click();
});

Then(
  "l'identifiant interne modifié n'est pas affiché dans la vue de détails du PDL",
  async ({ page, sharedState }) => {
    const modifiedValue = sharedState.pdlTimestampModified!;
    const identifiantRow = page
      .locator('.attribute-row')
      .filter({ hasText: creationPdl.pdlDetailsIdentifiantInterneLabel });
    await expect(
      identifiantRow.locator('.attribute-value'),
    ).not.toContainText(modifiedValue);
  },
);

Then(
  "l'identifiant interne modifié est affiché dans la vue de détails du PDL",
  async ({ page, sharedState }) => {
    const modifiedValue = sharedState.pdlTimestampModified!;
    // TODO a11y: migration requise dans le template pdl-details-data (div.attribute-row → <dl>/<dt>/<dd>).
    // Après migration, remplacer .attribute-row/.attribute-value par getByRole('term') + getByRole('definition')
    const identifiantRow = page
      .locator('.attribute-row')
      .filter({ hasText: creationPdl.pdlDetailsIdentifiantInterneLabel });
    await expect(
      identifiantRow.locator('.attribute-value'),
    ).toContainText(modifiedValue);
  },
);

// --- Visibilité des champs ---

Then('le champ {string} est affiché', async ({ page }, fieldLabel: string) => {
  await expect(page.locator('actee-form-field').filter({ hasText: fieldLabel })).toBeVisible();
});

Then('le champ {string} n\'est pas affiché', async ({ page }, fieldLabel: string) => {
  await expect(page.locator('actee-form-field').filter({ hasText: fieldLabel })).not.toBeVisible();
});

// --- Validation formulaire PDL ---

Then(
  'le message d\'erreur {string} est affiché sous le champ {string}',
  async ({ page }, errorCode: string, fieldLabel: string) => {
    const errorTemplate = ERROR_MESSAGES[errorCode]?.message ?? '';
    // Les messages avec {{param}} sont interpolés par le pipe Angular (ex. ER_007 : {{max}} → 20).
    // Étapes : 1) remplacer {{param}} par un marqueur neutre, 2) échapper les métacaractères regex,
    // 3) substituer le marqueur par .+ pour matcher la valeur résolue.
    const WILDCARD = '\x00WILDCARD\x00';
    const escaped = errorTemplate
      .replace(/\{\{\w+\}\}/g, WILDCARD)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(new RegExp(WILDCARD, 'g'), '.+');
    const errorPattern = new RegExp(escaped);
    const fieldContainer = page.locator('actee-form-field').filter({ hasText: fieldLabel });
    await expect(fieldContainer.locator('actee-error-message')).toContainText(errorPattern);
  },
);

Then(
  'je dois arriver sur la page des points de livraison avec un tableau qui liste des PDL',
  async ({ page }) => {
    await expect(page).toHaveURL(new RegExp(pdlPage.urlPath));
    const heading = page.getByRole('heading', { name: pdlPage.heading });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeVisible();
    await expect(page.getByLabel(pdlPage.dataTable, { exact: true })).toBeVisible();
    await expect(page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row').first()).toBeVisible();
  },
);

// --- Ligne de filtres ---

When('je déplie les filtres du tableau des PDL', async ({ page }) => {
  await page.getByRole('button', { name: pdlFilters.filterButton, exact: true }).click();
  await expect(filtersBar(page)).toBeVisible();
});

When("j'ouvre le filtre PDL {string}", async ({ page }, label: string) => {
  await filterButton(page, label).click();
});

Then('le panneau du filtre PDL {string} est affiché', async ({ page }, label: string) => {
  await expect(filtersBar(page).getByRole('listbox', { name: label })).toBeVisible();
});

Then('le panneau du filtre PDL {string} est fermé', async ({ page }, label: string) => {
  await expect(filtersBar(page).getByRole('listbox', { name: label })).not.toBeVisible();
});

Then('le panneau de filtre liste au moins une valeur', async ({ page }) => {
  await expect(filtersBar(page).getByRole('option').first()).toBeVisible();
});

Then('le bouton Filtrer du tableau des PDL est affiché', async ({ page }) => {
  await expect(
    page.getByRole('button', { name: pdlFilters.filterButton, exact: true }),
  ).toBeVisible();
});

Then("le bouton Filtrer du tableau des PDL n'est pas affiché", async ({ page }) => {
  await expect(
    page.getByRole('button', { name: pdlFilters.filterButton, exact: true }),
  ).not.toBeVisible();
});

When('je coche la valeur de filtre {string}', async ({ page }, label: string) => {
  await filtersBar(page).getByRole('option', { name: label, exact: true }).click();
});

When('je décoche la valeur de filtre {string}', async ({ page }, label: string) => {
  await filtersBar(page).getByRole('option', { name: label, exact: true }).click();
});

When('je clique sur Tout effacer dans la ligne de filtres des PDL', async ({ page }) => {
  await filtersBar(page).getByRole('button', { name: pdlFilters.clearAllButton }).last().click();
});

When('je clique en dehors du panneau de filtre', async ({ page }) => {
  await page.getByRole('heading', { name: pdlPage.heading }).click();
});

Then(
  'seules les lignes de type {string} sont affichées dans le tableau des PDL',
  async ({ page }, energyLabel: string) => {
    const rows = page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row');
    await expect(rows.first()).toBeVisible();
    await expect(async () => {
      const count = await rows.count();
      for (let i = 0; i < count; i++) {
        await expect(rows.nth(i).locator('td').first()).toContainText(energyLabel);
      }
    }).toPass();
  },
);

Then(
  'seules les lignes rattachées à {string} sont affichées dans le tableau des PDL',
  async ({ page }, typeRattachement: string) => {
    const rows = page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row');
    await expect(rows.first()).toBeVisible();
    await expect(async () => {
      const badges = await rows.locator('[data-test="type-rattachement"]').allTextContents();
      expect(badges.length).toBeGreaterThan(0);
      expect(badges.map((badge) => badge.trim())).toEqual(
        badges.map(() => typeRattachement),
      );
    }).toPass();
  },
);

Then(
  'des lignes de type {string} et de type {string} sont affichées dans le tableau des PDL',
  async ({ page }, label1: string, label2: string) => {
    const table = page.getByLabel(pdlPage.tableBodyRows);
    await expect(table.locator('tbody').getByRole('row').first()).toBeVisible();
    await expect(table.getByText(label1).first()).toBeVisible();
    await expect(table.getByText(label2).first()).toBeVisible();
  },
);

Then(
  'le filtre PDL {string} affiche un tag avec le nombre {string}',
  async ({ page }, label: string, count: string) => {
    await expect(filterButton(page, label).locator('actee-badge')).toHaveText(count);
  },
);

Then("le filtre PDL {string} n'affiche pas de tag", async ({ page }, label: string) => {
  await expect(filterButton(page, label).locator('actee-badge')).not.toBeVisible();
});

Then('tous les PDL sont affichés dans le tableau des PDL', async ({ page }) => {
  await expect(
    page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row').first(),
  ).toBeVisible();
});

Then(
  'le message {string} est affiché à la place du tableau des PDL',
  async ({ page }, message: string) => {
    await expect(page.getByRole('heading', { name: message })).toBeVisible();
  },
);

// --- Setup tableau-pdl ---

Given('je charge l\'identifiant PDL du setup tableau-pdl', async ({ sharedState }) => {
  const data = JSON.parse(
    fs.readFileSync(TABLEAU_PDL_DATA_PATH, 'utf-8'),
  ) as TableauPdlTestData;
  sharedState.pdlIdentifiant = data.pdlIdentifier;
});

// --- Setup edition-pdl ---

Given('je charge l\'identifiant PDL du setup edition-pdl', async ({ sharedState }) => {
  const data = JSON.parse(
    fs.readFileSync(EDITION_PDL_DATA_PATH, 'utf-8'),
  ) as EditionPdlTestData;
  sharedState.pdlIdentifiant = data.pdlIdentifier;
});

// --- Recherche ---

When('je vide le champ de recherche des PDL', async ({ page }) => {
  await page.getByLabel(pdlPage.searchInput).clear();
});

Then('le tableau des PDL affiche au moins un résultat', async ({ page }) => {
  await expect(
    page.getByLabel(pdlPage.tableBodyRows).locator('tbody').getByRole('row').first(),
  ).toBeVisible();
});

// --- Drawer ---

When('je clique sur le premier PDL du tableau', async ({ page }) => {
  await page
    .getByLabel(pdlPage.tableBodyRows)
    .locator('tbody')
    .getByRole('row')
    .first()
    .click();
});

When('je ferme le drawer du PDL', async ({ page }) => {
  await page.getByRole('button', { name: 'Fermer', exact: true }).click();
});

Then('le drawer de détails du PDL n\'est plus affiché', async ({ page }) => {
  await expect(page.getByRole('heading', { name: creationPdl.pdlDetailsTitle, level: 1 })).not.toBeVisible();
});

