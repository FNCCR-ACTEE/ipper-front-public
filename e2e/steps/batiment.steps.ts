import { createBdd } from 'playwright-bdd';
import { test, expect } from '../support/fixtures';
import { ariaLabels } from '../support/aria-labels';
import { identiteBatiment, hpeBatiment, sitesPage, identiteSite } from '../support/selectors';
import { clickSiteInSitesTable } from '../support/sites-table.helpers';
const BATIMENTS_SITE_NOM = 'e2e-batiments';

const { Given, When, Then } = createBdd(test);

// --- Navigation vers le bâtiment ---

When('je clique sur le premier bâtiment dans la liste', async ({ page }) => {
  // TODO a11y: ipper-batiment-card utilise un <div role="button"> au lieu de <button>.
  // Fix requis dans le composant (utiliser <button>). Après fix, remplacer par getByRole('button', { name: /Bâtiment/ }).first()
  const firstBatimentCard = page
    .locator('ipper-batiment-card [role="button"]')
    .first();
  await firstBatimentCard.scrollIntoViewIfNeeded();
  await firstBatimentCard.click();
});

Then("je suis sur la page d'identité du bâtiment", async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(identiteBatiment.urlPath));
  // Attendre que les deux sections soient visibles
  await expect(
    page.getByRole('region', { name: new RegExp(identiteBatiment.surfaceSectionTitle) }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: new RegExp(identiteBatiment.generalSectionTitle) }),
  ).toBeVisible();
});

// --- Section Surface ---

When('je clique sur Modifier dans la section Surface', async ({ page }) => {
  const surfaceRegion = page.getByRole('region', {
    name: new RegExp(identiteBatiment.surfaceSectionTitle),
  });
  // TODO a11y: actee-button-link ne rend pas un <button> natif. Fix requis dans la lib actee (utiliser <button> ou role="button").
  // Après fix, remplacer par surfaceRegion.getByRole('button', { name: identiteBatiment.modifierButton })
  await surfaceRegion.getByText(identiteBatiment.modifierButton).click();
});

When(
  'je modifie la surface plancher et je garde la nouvelle valeur en mémoire',
  async ({ page, sharedState }) => {
    const surfaceRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.surfaceSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par surfaceRegion.getByLabel('Surface plancher')
    const field = surfaceRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.surfacePlancherLabel });
    const input = field.locator('input');
    const newValue = String(Math.floor(Math.random() * 900) + 100);
    sharedState.batimentSurfacePlancher = newValue;
    await input.scrollIntoViewIfNeeded();
    await input.fill(newValue);
  },
);

When(
  'je sauvegarde les modifications de la section Surface',
  async ({ page }) => {
    const surfaceRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.surfaceSectionTitle),
    });
    const btn = surfaceRegion.getByRole('button', {
      name: identiteBatiment.sauvegarderButton,
    });
    await expect(btn).toBeEnabled();
    await btn.click();
  },
);

Then(
  'la notification de succès de mise à jour des surfaces est affichée',
  async ({ page }) => {
    await expect(
      page.getByText(identiteBatiment.surfaceSuccessMessage),
    ).toBeVisible();
  },
);

Then(
  'la surface plancher modifiée est affichée dans la section Surface',
  async ({ page, sharedState }) => {
    const surfaceRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.surfaceSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par surfaceRegion.getByLabel('Surface plancher')
    const field = surfaceRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.surfacePlancherLabel });
    // En lecture, la surface plancher est rendue dans un <div class="surface-readonly-label">
    // au format "662m²" suivi éventuellement de "(dont Xm² chauffée)".
    // toHaveText ne normalise pas les espaces face à une regex : le texte brut est
    // " 878m² ", d'où le \s* après l'ancre. L'ancre évite qu'une valeur comme "62"
    // matche "662m²" ou la surface chauffée.
    await expect(field.locator('.surface-readonly-label')).toHaveText(
      new RegExp(`^\\s*${sharedState.batimentSurfacePlancher!}m²`),
    );
  },
);

// --- Section Informations générales ---

When(
  'je clique sur Modifier dans la section Informations générales',
  async ({ page }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-button-link ne rend pas un <button> natif. Fix requis dans la lib actee (utiliser <button> ou role="button").
    // Après fix, remplacer par generalRegion.getByRole('button', { name: identiteBatiment.modifierButton })
    await generalRegion.getByText(identiteBatiment.modifierButton).click();
  },
);

When(
  'je sélectionne la première adresse du bâtiment',
  async ({ page }) => {
    const adresseItem = page
      .getByRole('option')
      .and(page.locator(':not([disabled])'))
      .first();
    await adresseItem.click();
    await page.locator('.actee-select-input__backdrop').click({ timeout: 3000 }).catch(() => {});
  },
);

When(
  'je modifie le nom du bâtiment et je garde la nouvelle valeur en mémoire',
  async ({ page, sharedState }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par generalRegion.getByLabel('Nom du bâtiment')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.nomLabel });
    const input = field.locator('input');
    const newNom = `Bat-e2e-${Date.now()}`;
    sharedState.batimentNom = newNom;
    await input.scrollIntoViewIfNeeded();
    await input.fill(newNom);
  },
);

When(
  'je modifie le propriétaire du bâtiment et je garde la nouvelle valeur en mémoire',
  async ({ page, sharedState }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par generalRegion.getByLabel('Propriétaire du bâtiment')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.proprietaireLabel });
    const input = field.locator('input');
    const newProprietaire = `Prop-e2e-${Date.now()}`;
    sharedState.batimentProprietaire = newProprietaire;
    await input.scrollIntoViewIfNeeded();
    await input.fill(newProprietaire);
  },
);

When(
  "je modifie l'occupant principal du bâtiment et je garde la nouvelle valeur en mémoire",
  async ({ page, sharedState }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par generalRegion.getByLabel('Occupant principal')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.occupantPrincipalLabel });
    const input = field.locator('input');
    const newOccupant = `Occ-e2e-${Date.now()}`;
    sharedState.batimentOccupantPrincipal = newOccupant;
    await input.scrollIntoViewIfNeeded();
    await input.fill(newOccupant);
  },
);

When(
  "je modifie l'usage principal du bâtiment et je garde la nouvelle valeur en mémoire",
  async ({ page, sharedState }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par generalRegion.getByLabel('Usage principal du bâtiment')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.usagePrincipalLabel });
    // TODO a11y: le composant actee-select ne lie pas le label à l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par field.getByRole('combobox')
    await field.locator('actee-select-input button').first().click();
    const usageItem = page
      .getByRole('option', { name: identiteBatiment.usageModifie, exact: true })
      .and(page.locator(':not([disabled])'));
    await usageItem.scrollIntoViewIfNeeded();
    await usageItem.click();
    await page.locator('.actee-select-input__backdrop').click({ timeout: 3000 }).catch(() => {});
    sharedState.batimentUsagePrincipal = identiteBatiment.usageModifie;
  },
);

When(
  'je sauvegarde les modifications de la section Informations générales',
  async ({ page }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    const btn = generalRegion.getByRole('button', {
      name: identiteBatiment.sauvegarderButton,
    });
    await expect(btn).toBeEnabled();
    await btn.click();
  },
);

Then(
  'la notification de succès de mise à jour du bâtiment est affichée',
  async ({ page, sharedState }) => {
    await expect(
      page.getByText(
        identiteBatiment.generalSuccessMessage(sharedState.batimentNom!),
      ),
    ).toBeVisible();
  },
);

Then(
  "le nom modifié est affiché dans l'en-tête du bâtiment",
  async ({ page, sharedState }) => {
    await expect(
      page.getByRole('heading', { name: sharedState.batimentNom!, level: 2 }),
    ).toBeVisible();
  },
);

Then(
  'le propriétaire modifié est affiché dans la section Informations générales',
  async ({ page, sharedState }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par generalRegion.getByLabel('Propriétaire du bâtiment')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.proprietaireLabel });
    await expect(field.locator('input')).toHaveValue(
      sharedState.batimentProprietaire!,
    );
  },
);

Then(
  "l'occupant principal modifié est affiché dans la section Informations générales",
  async ({ page, sharedState }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par generalRegion.getByLabel('Occupant principal')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.occupantPrincipalLabel });
    await expect(field.locator('input')).toHaveValue(
      sharedState.batimentOccupantPrincipal!,
    );
  },
);

Then(
  "l'usage principal modifié est affiché dans l'en-tête du bâtiment",
  async ({ page, sharedState }) => {
    const header = page.locator('.identite-batiment-header');
    await expect(
      header.getByText(sharedState.batimentUsagePrincipal!),
    ).toBeVisible();
  },
);

// --- Section Niveau de Performance Énergétique (HPE) ---

/** Le bouton de la carte HPE est libellé « Renseigner » ou « Modifier » selon l'état. */
const hpeButtonLabel = new RegExp(
  `${hpeBatiment.renseignerButton}|${hpeBatiment.modifierButton}`,
);

function formatDateFr(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

When('je clique sur le bouton HPE de la section', async ({ page }) => {
  const hpeRegion = page.getByRole('region', {
    name: new RegExp(hpeBatiment.sectionTitle),
  });
  await hpeRegion.getByRole('button', { name: hpeButtonLabel }).click();
});

When(
  'je sélectionne le niveau {string} dans la modale',
  async ({ page }, niveau: string) => {
    const radio = page.getByRole('radio', { name: niveau, exact: true });
    await radio.click();
  },
);

When("je renseigne les informations de l'audit HPE", async ({ page }) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const inOneYear = new Date();
  inOneYear.setFullYear(inOneYear.getFullYear() + 1);

  // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
  // Après fix, remplacer par getByLabel(...)
  const referenceField = page
    .locator('actee-form-field')
    .filter({ hasText: hpeBatiment.referenceAuditLabel });
  await referenceField.locator('input').fill('AUD-E2E-001');

  const dateRealisationField = page
    .locator('actee-form-field')
    .filter({ hasText: hpeBatiment.dateRealisationAuditLabel });
  await dateRealisationField.locator('input').fill(formatDateFr(yesterday));

  const dateEnvisageeField = page
    .locator('actee-form-field')
    .filter({ hasText: hpeBatiment.dateEnvisageeLabel });
  await dateEnvisageeField.locator('input').fill(formatDateFr(inOneYear));
});

When(
  "je renseigne la date d'atteinte du niveau HPE",
  async ({ page }) => {
    const today = new Date();
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id).
    // Après fix, remplacer par getByLabel(...)
    const field = page
      .locator('actee-form-field')
      .filter({ hasText: hpeBatiment.dateAtteinteLabel });
    await field.locator('input').fill(formatDateFr(today));
  },
);

When(
  'je valide la modale de performance énergétique',
  async ({ page }) => {
    const btn = page.getByRole('button', { name: hpeBatiment.validerButton, exact: true });
    await expect(btn).toBeEnabled();
    await btn.click();
  },
);

Then(
  'la notification de succès de mise à jour du niveau HPE est affichée',
  async ({ page }) => {
    await expect(
      page.getByText(hpeBatiment.successMessage),
    ).toBeVisible();
  },
);

Then(
  'le niveau {string} est affiché dans la section HPE',
  async ({ page }, niveau: string) => {
    const hpeRegion = page.getByRole('region', {
      name: new RegExp(hpeBatiment.sectionTitle),
    });
    const expectedDescription = hpeBatiment.descriptions[niveau];
    await expect(hpeRegion.getByText(expectedDescription)).toBeVisible();
  },
);

// ─── Given : navigation vers la fiche bâtiment ───────────────────────────────

Given(
  'je suis sur la fiche du bâtiment {string}',
  async ({ page, sharedState }, batimentNom: string) => {
    await page.getByLabel(ariaLabels.nav.linkSites).click();
    await expect(page).toHaveURL(new RegExp(sitesPage.urlPath));
    await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();

    sharedState.siteName = BATIMENTS_SITE_NOM;
    sharedState.batimentNom = batimentNom;
    await clickSiteInSitesTable(page, BATIMENTS_SITE_NOM);
    await expect(page).toHaveURL(new RegExp(identiteSite.urlPath));

    // TODO a11y: ipper-batiment-card utilise un <div role="button"> au lieu de <button>.
    // Après fix, remplacer par getByRole('button', { name: batimentNom })
    const batimentCard = page
      .locator('ipper-batiment-card [role="button"]')
      .filter({ hasText: batimentNom });
    await batimentCard.scrollIntoViewIfNeeded();
    await batimentCard.click();
    await expect(page).toHaveURL(new RegExp(identiteBatiment.urlPath));
  },
);

Given('je note le statut HPE actuel', async ({ page, sharedState }) => {
  const hpeRegion = page.getByRole('region', {
    name: new RegExp(hpeBatiment.sectionTitle),
  });
  const content = hpeRegion.locator(hpeBatiment.contentClass);
  sharedState.batimentHpeInitialState = ((await content.textContent()) ?? '').trim();
});

// ─── When : formulaire Surface ────────────────────────────────────────────────

When(
  'je saisis un nom de bâtiment de plus de 50 caractères',
  async ({ page }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input.
    // Après fix, remplacer par generalRegion.getByLabel('Nom du bâtiment')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.nomLabel });
    const input = field.locator('input');
    await input.scrollIntoViewIfNeeded();
    await input.fill(identiteBatiment.nomTropLong);
    await page.keyboard.press('Tab');
  },
);

When(
  'je saisis un nom de bâtiment avec des caractères spéciaux interdits',
  async ({ page }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input.
    // Après fix, remplacer par generalRegion.getByLabel('Nom du bâtiment')
    const field = generalRegion
      .locator('actee-form-field')
      .filter({ hasText: identiteBatiment.nomLabel });
    const input = field.locator('input');
    await input.scrollIntoViewIfNeeded();
    await input.fill(identiteBatiment.nomCaracteresInterdits);
    await page.keyboard.press('Tab');
  },
);

When('j\'ouvre le menu déroulant {string}', async ({ page }, fieldLabel: string) => {
  const generalRegion = page.getByRole('region', {
    name: new RegExp(identiteBatiment.generalSectionTitle),
  });
  const field = generalRegion
    .locator('actee-form-field')
    .filter({ hasText: fieldLabel });
  await field.locator('actee-select-input button').first().click();
});

When(
  'je saisis une date future dans le champ {string}',
  async ({ page }, fieldLabel: string) => {
    const inOneYear = new Date();
    inOneYear.setFullYear(inOneYear.getFullYear() + 1);
    const fieldContainer = page
      .locator('actee-form-field')
      .filter({ hasText: fieldLabel });
    const input = fieldContainer.locator('input').first();
    await input.scrollIntoViewIfNeeded();
    await input.fill(formatDateFr(inOneYear));
    await page.keyboard.press('Tab');
  },
);

When('j\'annule la modale de performance énergétique', async ({ page }) => {
  const modal = page.getByRole('dialog');
  const btn = modal.getByRole('button', { name: hpeBatiment.annulerButton, exact: true });
  await expect(btn).toBeVisible();
  await btn.click();
});

// ─── Then : validations formulaire Surface ────────────────────────────────────

Then(
  'un message d\'erreur de validation est affiché dans la section Surface',
  async ({ page }) => {
    const surfaceRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.surfaceSectionTitle),
    });
    await expect(surfaceRegion.locator('actee-error-message').first()).toBeVisible();
  },
);

// ─── Then : validations formulaire Informations générales ─────────────────────

Then(
  'un message d\'erreur de validation est affiché dans la section Informations générales',
  async ({ page }) => {
    const generalRegion = page.getByRole('region', {
      name: new RegExp(identiteBatiment.generalSectionTitle),
    });
    await expect(generalRegion.locator('actee-error-message').first()).toBeVisible();
  },
);

Then(
  'le menu déroulant affiche au moins une adresse disponible',
  async ({ page }) => {
    // TODO a11y: actee-dropover-item n'a pas de rôle accessible.
    // Après fix, remplacer par getByRole('option')
    await expect(page.locator('actee-dropover-item').first()).toBeVisible();
  },
);

// ─── Then : verrouillage mutuel et désactivation ──────────────────────────────

Then(
  'le bouton {string} est désactivé dans la section {string}',
  async ({ page }, buttonLabel: string, sectionName: string) => {
    const sectionTitleMap: Record<string, string> = {
      Surface: identiteBatiment.surfaceSectionTitle,
      'Informations générales': identiteBatiment.generalSectionTitle,
    };
    const sectionTitle = sectionTitleMap[sectionName] ?? sectionName;
    const section = page.getByRole('region', { name: new RegExp(sectionTitle) });

    // Sauvegarder (acteeButton) comme Modifier (acteeLink) rendent un <button> natif
    await expect(section.getByRole('button', { name: buttonLabel })).toBeDisabled();
  },
);

Then('le bouton de la carte HPE est désactivé', async ({ page }) => {
  const hpeRegion = page.getByRole('region', {
    name: new RegExp(hpeBatiment.sectionTitle),
  });
  await expect(hpeRegion.getByRole('button', { name: hpeButtonLabel })).toBeDisabled();
});

// ─── Then : modale HPE ────────────────────────────────────────────────────────

Then('la modale HPE est fermée', async ({ page }) => {
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

Then('le statut HPE est identique au statut noté', async ({ page, sharedState }) => {
  const hpeRegion = page.getByRole('region', {
    name: new RegExp(hpeBatiment.sectionTitle),
  });
  const content = hpeRegion.locator(hpeBatiment.contentClass);
  const currentText = ((await content.textContent()) ?? '').trim();
  expect(currentText).toBe(sharedState.batimentHpeInitialState ?? '');
});

Then(
  'la référence audit {string} est affichée dans la carte HPE',
  async ({ page }, reference: string) => {
    const hpeRegion = page.getByRole('region', {
      name: new RegExp(hpeBatiment.sectionTitle),
    });
    await expect(hpeRegion.getByText(reference)).toBeVisible();
  },
);

Then(
  'un message d\'erreur de plage de dates est affiché dans la modale HPE',
  async ({ page }) => {
    const modal = page.getByRole('dialog');
    await expect(modal.locator('actee-error-message').first()).toBeVisible();
  },
);

Then('un message d\'erreur est affiché dans la modale HPE', async ({ page }) => {
  const modal = page.getByRole('dialog');
  await expect(modal.locator('actee-error-message').first()).toBeVisible();
});

