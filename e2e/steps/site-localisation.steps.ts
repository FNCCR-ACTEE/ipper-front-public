import { createBdd } from 'playwright-bdd';
import { Locator, Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { sitesPage, siteStatut } from '../support/selectors';
import { siteNameCell } from '../support/sites-table.helpers';

const { When, Then } = createBdd(test);

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Tableau des sites affiché : « Tableau des sites » ou « Tableau des sites non-localisés »
 * selon le filtre (le préfixe exclut le bouton « Exporter le tableau des sites »).
 */
function sitesTable(page: Page): Locator {
  return page.getByLabel(new RegExp(`^${sitesPage.tableBodyRows}`));
}

function tableRowForSite(page: Page, nom: string): Locator {
  return sitesTable(page)
    .locator('tbody')
    .getByRole('row')
    .filter({
      has: siteNameCell(page, nom),
    });
}

function localiserButtonForSite(page: Page, nom: string): Locator {
  return tableRowForSite(page, nom).getByRole('button', {
    name: sitesPage.localiserSiteButton(nom),
  });
}

function notLocatedBanner(page: Page): Locator {
  // TODO a11y : le bandeau n'a pas de rôle accessible propre, on cible via classe.
  return page.locator('.toolbar-not-located');
}

async function cellOfColumn(page: Page, nom: string, colonne: string): Promise<Locator> {
  // Attend le rendu du tableau avant de lire ses en-têtes (lecture sans nouvel essai)
  await expect(tableRowForSite(page, nom)).toBeVisible();
  const headers = await sitesTable(page).getByRole('columnheader').allTextContents();
  const index = headers.findIndex((header) => header.trim() === colonne);
  expect(index, `colonne "${colonne}" introuvable`).toBeGreaterThanOrEqual(0);
  return tableRowForSite(page, nom).getByRole('cell').nth(index);
}

function ficheSiteHeader(page: Page): Locator {
  // Le header est positionné au-dessus de la région "Fiche d'identité du site".
  // TODO a11y : le composant header n'a pas de rôle accessible propre, on cible via classe.
  return page.locator('.identite-site-header');
}

function nonLocaliseCard(page: Page): Locator {
  return page.getByRole('region', {
    name: 'Pourquoi mon site est non-localisé ?',
  });
}

function adresseNonVerifieeBlock(page: Page): Locator {
  // TODO a11y : pas de rôle accessible — cible la classe portant la sémantique « adresse non vérifiée ».
  return page.locator('.identite-adresse-non-verifiee');
}

function adresseTag(page: Page, label: string): Locator {
  return adresseNonVerifieeBlock(page).locator('actee-badge', { hasText: label });
}

// ─── Tableau ──────────────────────────────────────────────────────────────────

Then(
  'la ligne du site {string} est signalée en erreur',
  async ({ page }, nom: string) => {
    await expect(tableRowForSite(page, nom)).toHaveClass(/\berror\b/);
  },
);

Then(
  "la ligne du site {string} n'est pas signalée en erreur",
  async ({ page }, nom: string) => {
    const row = tableRowForSite(page, nom);
    await expect(row).toBeVisible();
    await expect(row).not.toHaveClass(/\berror\b/);
  },
);

Then(
  'aucun badge "Non-localisé" n\'est affiché sur la ligne du site {string}',
  async ({ page }, nom: string) => {
    const row = tableRowForSite(page, nom);
    await expect(row).toBeVisible();
    await expect(row.getByText('Non-localisé', { exact: true })).toHaveCount(0);
  },
);

When('je survole la ligne du site {string}', async ({ page }, nom: string) => {
  await tableRowForSite(page, nom).hover();
});

When(
  'je survole le bouton "Localiser" de la ligne du site {string}',
  async ({ page }, nom: string) => {
    await localiserButtonForSite(page, nom).hover();
  },
);

Then(
  'le bouton "Localiser" de la ligne du site {string} est visible',
  async ({ page }, nom: string) => {
    await expect(localiserButtonForSite(page, nom)).toBeVisible();
  },
);

Then(
  'aucun bouton "Localiser" n\'est visible sur la ligne du site {string}',
  async ({ page }, nom: string) => {
    await expect(localiserButtonForSite(page, nom)).toBeHidden();
  },
);

Then("l'infobulle {string} est affichée", async ({ page }, texte: string) => {
  await expect(page.getByRole('tooltip')).toContainText(texte);
});

Then(
  'le bandeau des sites non-localisés affiche {string}',
  async ({ page }, texte: string) => {
    await expect(notLocatedBanner(page)).toContainText(texte);
  },
);

Then(
  'la colonne {string} de la ligne du site {string} affiche {string}',
  async ({ page }, colonne: string, nom: string, valeur: string) => {
    const cell = await cellOfColumn(page, nom, colonne);
    await expect(cell).toHaveText(valeur);
  },
);

// ─── Fiche : en-tête (critère 1) ──────────────────────────────────────────────

Then(
  'le badge "Site non-localisé" est affiché dans l\'en-tête de la fiche site, visible sans scroll',
  async ({ page }) => {
    const badge = ficheSiteHeader(page).getByText('Site non-localisé', {
      exact: true,
    });
    await expect(badge).toBeVisible();
    await expect(badge).toBeInViewport();
  },
);

Then(
  'aucun badge "Site non-localisé" n\'est affiché dans l\'en-tête de la fiche site',
  async ({ page }) => {
    await expect(
      ficheSiteHeader(page).getByText('Site non-localisé', { exact: true }),
    ).toHaveCount(0);
  },
);

Then(
  "le statut et les actions de l'en-tête de la fiche site restent affichés",
  async ({ page }) => {
    const header = ficheSiteHeader(page);
    // Status switch (Brouillon / Vérifié) : TODO a11y, pas de rôle dédié.
    await expect(header.locator('actee-status-switch')).toBeVisible();
    await expect(header.getByRole('group', { name: 'Actions' })).toBeVisible();
  },
);

// ─── Fiche : card explicative (critère 2) ─────────────────────────────────────

Then('la card "Pourquoi mon site est non-localisé ?" est affichée', async ({ page }) => {
  await expect(nonLocaliseCard(page)).toBeVisible();
});

Then(
  'la card "Pourquoi mon site est non-localisé ?" n\'est pas affichée',
  async ({ page }) => {
    await expect(nonLocaliseCard(page)).toHaveCount(0);
  },
);

Then(
  'la card "Pourquoi mon site est non-localisé ?" contient un texte explicatif',
  async ({ page }) => {
    // TODO a11y : pas de rôle propre pour le paragraphe explicatif, on cible la classe.
    await expect(
      nonLocaliseCard(page).locator('.site-not-located-card__text'),
    ).toBeVisible();
  },
);

Then(
  'la card "Pourquoi mon site est non-localisé ?" contient le bouton {string}',
  async ({ page }, label: string) => {
    await expect(
      nonLocaliseCard(page).getByRole('button', { name: label }),
    ).toBeVisible();
  },
);

// ─── Fiche : adresse non vérifiée (critère 3) ─────────────────────────────────

Then(
  'le champ "Adresse principale du site" affiche {string}',
  async ({ page }, texte: string) => {
    const block = adresseNonVerifieeBlock(page);
    await expect(block).toBeVisible();
    await expect(block).toContainText(texte);
  },
);

Then(
  "le tag {string} est affiché à côté de l'adresse",
  async ({ page }, label: string) => {
    await expect(adresseTag(page, label)).toBeVisible();
  },
);

Then(
  "le survol du tag {string} affiche l'infobulle {string}",
  async ({ page }, label: string, titre: string) => {
    await adresseTag(page, label).hover();
    await expect(page.getByRole('tooltip')).toContainText(titre);
  },
);

// ─── Fiche : adresse absente (critère 4) ──────────────────────────────────────

Then(
  'le champ "Adresse principale du site" affiche "Manquante" en rouge',
  async ({ page }) => {
    // La classe `.identite-adresse-manquante` garantit `color: var(--text-error)`.
    const manquante = page.locator('.identite-adresse-manquante');
    await expect(manquante).toBeVisible();
    await expect(manquante).toHaveText('Manquante');
  },
);

// ─── Fiche : panneau cartographie (critère 5) ─────────────────────────────────

Then(
  "la carte 3D n'est pas affichée, un empty state est affiché à la place",
  async ({ page }) => {
    // TODO a11y : pas de rôle dédié pour l'empty state, ciblage par classe.
    await expect(page.locator('.identite-sidebar-map__empty')).toBeVisible();
    await expect(page.locator('ipper-map')).toHaveCount(0);
  },
);

Then(
  'un encart "RNB non-associés" invitant à configurer le site est affiché sous l\'empty state',
  async ({ page }) => {
    const encart = page.getByRole('note').filter({ hasText: 'RNB non-associés' });
    await expect(encart).toBeVisible();
    await expect(encart).toContainText('configurer votre site');
  },
);

// ─── Contrôle négatif (cas A) ────────────────────────────────────────────────

Then(
  "aucun tag d'adresse non vérifiée n'est affiché dans la fiche site",
  async ({ page }) => {
    await expect(page.locator('ipper-adresse-non-verifiee-badge')).toHaveCount(0);
  },
);
