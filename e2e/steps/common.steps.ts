import { createBdd } from 'playwright-bdd';
import type { Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { url, accueil, nav, sitesPage, pdlPage, identiteSite, siteStatut, vehiculesPage, eclairagePublicPage, creationSite } from '../support/selectors';
import { clickSiteInSitesTable } from '../support/sites-table.helpers';

const { Given, When, Then } = createBdd(test);

const DEFAULT_OP_ID = '219400801';

const sectionPaths: Record<string, string> = {
  'Points de livraison': 'pdl',
  'Création de PDL': 'creation-pdl',
  Sites: 'sites',
  Accueil: 'accueil',
  Véhicules: 'vehicules',
  'Éclairage public': 'eclairage-public',
  'Création de site': 'creation-site'
};

async function waitForSectionReady(page: Page, section: string): Promise<void> {
  switch (section) {
    case 'Sites':
      await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();
      break;
    case 'Points de livraison':
      // Le titre inclut le compteur de PDL ("Points de livraison (N)"), on ancre donc le match au début.
      await expect(page.getByRole('heading', { name: new RegExp(`^${pdlPage.heading}`) })).toBeVisible();
      await expect(
        page.getByLabel(pdlPage.dataTable, { exact: true }).or(
          page.getByRole('heading', { name: pdlPage.emptyStateHeading, exact: true }),
        ),
      ).toBeVisible({ timeout: 15_000 });
      break;
    case 'Véhicules':
      await expect(page.getByRole('heading', { name: vehiculesPage.heading, exact: true }).first()).toBeVisible();
      break;
    case 'Éclairage public':
      await expect(page.getByRole('heading', { name: eclairagePublicPage.heading, exact: true }).first()).toBeVisible();
      break;
    case 'Accueil':
      await expect(page.getByRole('heading', { name: accueil.heading, exact: true })).toBeVisible();
      break;
    case 'Création de site':
      await expect(page.getByRole('heading', { name: creationSite.headingText, exact: true })).toBeVisible();
      break;
  }
}

async function connectToIpper(page: Page): Promise<void> {
  await page.goto(url.root);
  await expect(page).toHaveURL(new RegExp(url.appPath));
  await expect(page.getByRole('heading', { name: accueil.heading })).toBeVisible();
}

function extractOpId(page: Page): string {
  const match = page.url().match(/\/app\/([^/]+)\//);
  if (!match) throw new Error(`Impossible d'extraire l'OP ID de l'URL : ${page.url()}`);
  return match[1];
}

Given("l'application Ipper est démarrée", async () => {
  // No-op : le localStorage est injecté automatiquement par la fixture authenticatedPage
});

Given('je me connecte à Ipper', async ({ page }) => {
  await connectToIpper(page);
});

Given(
  'je me connecte à Ipper sur {string}',
  async ({ page }, section: string) => {
    const sectionPath = sectionPaths[section];
    if (!sectionPath) throw new Error(`Section inconnue : "${section}"`);
    await page.goto(`/app/${DEFAULT_OP_ID}/${sectionPath}`);
    await expect(page).toHaveURL(new RegExp(`/${sectionPath}`));
    await waitForSectionReady(page, section);
  },
);

Given(
  'je me connecte à Ipper sur {string} avec l\'OP {string}',
  async ({ page }, section: string, opId: string) => {
    const sectionPath = sectionPaths[section];
    if (!sectionPath) throw new Error(`Section inconnue : "${section}"`);
    await page.goto(`/app/${opId}/${sectionPath}`);
    await expect(page).toHaveURL(new RegExp(`/${sectionPath}`));
    await waitForSectionReady(page, section);
  },
);

When(
  'je navigue vers {string}',
  async ({ page }, section: string) => {
    const sectionPath = sectionPaths[section];
    if (!sectionPath) throw new Error(`Section inconnue : "${section}"`);
    const opId = extractOpId(page);
    await page.goto(`/app/${opId}/${sectionPath}`);
    await expect(page).toHaveURL(new RegExp(`/${sectionPath}`));
    await waitForSectionReady(page, section);
  },
);

Given('je sélectionne l\'OP {string}', async ({ page }, opId: string) => {
  await page.goto(`/app/${opId}/accueil`);
  await expect(page).toHaveURL(new RegExp(`/app/${opId}/`));
});

When(
  'je clique dans le menu de gauche sur {string}',
  async ({ page }, menuItemText: string) => {
    const linkByText: Record<string, string> = {
      Sites: nav.linkSites,
      'Points de livraison': nav.linkPointsDeLivraison,
      Accueil: nav.linkAccueil,
    };
    const label = linkByText[menuItemText];
    const previousUrl = page.url();
    if (label) {
      await page.getByLabel(label).click();
    } else {
      await page
        .getByRole('navigation', { name: nav.navigation })
        .getByText(menuItemText)
        .click();
    }
    await page.waitForURL((url) => url.toString() !== previousUrl);
  },
);

When('je clique sur {string}', async ({ page }, linkText: string) => {
  const visibleDialog = page.getByRole('dialog').filter({ visible: true });

  // Si un dialogue est ouvert, chercher d'abord à l'intérieur
  if (await visibleDialog.count() > 0) {
    const inDialogTarget = visibleDialog
      .getByRole('button', { name: linkText, exact: true })
      .or(visibleDialog.getByRole('link', { name: linkText, exact: true }))
      .filter({ visible: true });

    if (await inDialogTarget.count() > 0) {
      await inDialogTarget.click();
      return;
    }
  }

  // Fallback : cherche sur toute la page (bouton hors dialogue)
  await page
    .getByRole('button', { name: linkText, exact: true })
    .or(page.getByRole('link', { name: linkText, exact: true }))
    .filter({ visible: true })
    .click();
});

Then('le bouton {string} est activé', async ({ page }, buttonLabel: string) => {
  await expect(page.getByRole('button', { name: buttonLabel, exact: true })).toBeEnabled();
});

Then('le bouton {string} est désactivé', async ({ page }, buttonLabel: string) => {
  const dialog = page.getByRole('dialog');
  const isInDialog = await dialog.count() > 0;
  const baseLocator = isInDialog ? dialog : page;
  await expect(baseLocator.getByRole('button', { name: buttonLabel, exact: true })).toBeDisabled();
});

Then('le bouton {string} est affiché', async ({ page }, buttonLabel: string) => {
  await expect(page.getByRole('button', { name: buttonLabel, exact: true })).toBeVisible();
});

Then("le bouton {string} n'est pas affiché", async ({ page }, buttonLabel: string) => {
  await expect(page.getByRole('button', { name: buttonLabel, exact: true })).not.toBeVisible();
});

When('je mets le focus sur le bouton {string}', async ({ page }, buttonLabel: string) => {
  const button = page.getByRole('button', { name: buttonLabel, exact: true });
  await expect(button).toBeVisible();
  await button.focus();
});

When("j'appuie sur la touche {string}", async ({ page }, key: string) => {
  const keyMap: Record<string, string> = {
    Entrée: 'Enter',
    Tab: 'Tab',
    Échap: 'Escape',
    'Flèche bas': 'ArrowDown',
    'Flèche haut': 'ArrowUp',
    Espace: 'Space',
  };
  await page.keyboard.press(keyMap[key] ?? key);
});

// Valeur vide ("") : click + Tab pour déclencher touched sans remplir le champ.
// Valeur non vide : remplit le champ avec la valeur fournie puis Tab.
When(
  'je saisis {string} dans le champ {string}',
  async ({ page }, value: string, fieldLabel: string) => {
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par generalRegion.getByLabel('Propriétaire du bâtiment')
    const fieldContainer = page.locator('actee-form-field').filter({ hasText: fieldLabel });
    const input = fieldContainer.locator('input').first();
    await input.click();
    if (value) {
      await input.fill(value);
    }
    await page.keyboard.press('Tab');
  },
);

When('la modale est ouverte', async({page}) => {
  await page.getByRole('dialog').isVisible();
});

// ── Helpers partagés (historique + modale) ────────────────────────────────────

function getHistoriqueCardLabel(page: Page, year: string): string {
  if (page.url().includes('eclairage-public')) {
    return eclairagePublicPage.historiqueCardByYear(year);
  }
  return vehiculesPage.historiqueCardByYear(year);
}

function getEditModal(page: Page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'Modifier des données' }) });
}

function getAddModal(page: Page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'Renseigner des données' }) });
}

// ── Steps partagés entre features ─────────────────────────────────────────────

Given(
  'je suis sur la fiche du site {string}',
  async ({ page, sharedState }, siteNom: string) => {
    const opId = extractOpId(page);
    await page.goto(`/app/${opId}/sites`);
    await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();

    sharedState.siteName = siteNom;
    await clickSiteInSitesTable(page, siteNom);
    await expect(page).toHaveURL(new RegExp(identiteSite.urlPath));
    await expect(page.getByRole('region', { name: siteStatut.ficheSiteRegion })).toBeVisible();
  },
);

Then(
  "l'historique contient une entrée pour l'année {string}",
  async ({ page }, year: string) => {
    await expect(
      page.getByLabel(getHistoriqueCardLabel(page, year), { exact: true }),
    ).toBeVisible({ timeout: 5000 });
  },
);

Then(
  "l'historique ne contient pas d'entrée pour l'année {string}",
  async ({ page }, year: string) => {
    await expect(
      page.getByLabel(getHistoriqueCardLabel(page, year), { exact: true }),
    ).not.toBeVisible({ timeout: 5000 });
  },
);

When(
  'je clique sur "Modifier" pour l\'année {string}',
  async ({ page, sharedState }, year: string) => {
    if (page.url().includes('eclairage-public')) {
      sharedState.eclairageYear = year;
    } else {
      sharedState.vehiculesYear = year;
    }
    const card = page.getByLabel(getHistoriqueCardLabel(page, year), { exact: true });
    await card.scrollIntoViewIfNeeded();
    await card.getByRole('button', { name: 'Modifier' }).click();
    await expect(getEditModal(page)).toBeVisible();
  },
);

Then(
  'les années {string} et {string} ne sont pas proposées dans le sélecteur d\'année',
  async ({ page }, year1: string, year2: string) => {
    const modal = getAddModal(page);
    
    await modal.locator('actee-select-input').click();
    await page.getByRole('option', { name: year1, exact: true }).first().isDisabled();
    await page.getByRole('option', { name: year2, exact: true }).first().isDisabled();
    await page.keyboard.press('Escape');
  },
);
