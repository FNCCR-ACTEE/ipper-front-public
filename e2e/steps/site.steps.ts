import { createBdd } from 'playwright-bdd';
import type { Page } from '@playwright/test';
import * as fs from 'fs';
import {
  test,
  expect,
  type SharedState,
  siteParcelleMock,
  siteRnbMock,
  siteParcelleMock2,
  siteRnbMock2,
  siteRnbMockSansAdresse,
} from '../support/fixtures';
import { sitesPage, creationSite, identiteSite } from '../support/selectors';
import { ariaLabels } from '../support/aria-labels';
import { ERROR_MESSAGES } from '@shared/tools/error-messages';
import {
  TEST_DATA_PATH,
  type CreationSiteTestData,
} from '../features/creation-site-full/creation-site-full.paths';
import { siteNameCell } from '../support/sites-table.helpers';

function appendTestData(siteId: string, siteName: string): void {
  let data: CreationSiteTestData = { sites: [] };
  if (fs.existsSync(TEST_DATA_PATH)) {
    data = JSON.parse(fs.readFileSync(TEST_DATA_PATH, 'utf-8')) as CreationSiteTestData;
  }
  data.sites.push({ siteId, siteName });
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(data, null, 2));
}

const { Given, When, Then } = createBdd(test);

// ─── Helpers privés ───────────────────────────────────────────────────────────

/** Retourne le début du message d'erreur (avant tout placeholder {{...}}) */
function errorMessagePrefix(code: string): string {
  return (ERROR_MESSAGES[code]?.message ?? code).split('{{')[0].trim();
}

function currentTunnelStep(page: Page, label: string) {
  return page.locator(creationSite.currentTunnelStep, { hasText: label });
}

/**
 * Injecte une ou plusieurs parcelles via la facade Angular.
 *
 * `page.evaluate` s'exécute hors NgZone : l'ajout d'une parcelle mute un FormArray (non
 * réactif) et ne planifie donc aucun tick. Sans `ng.applyChanges`, le DOM n'est rafraîchi
 * qu'au prochain événement Angular (timer, requête HTTP…), ce qui rend les assertions
 * suivantes non déterministes — d'où des échecs en CI quand l'application est au repos.
 */
async function injectParcelles(
  page: Page,
  parcelles: { parcelle: typeof siteParcelleMock; rnbs: typeof siteRnbMock }[],
): Promise<void> {
  const rnbsByParcelle = new Map(
    parcelles.map(({ parcelle, rnbs }) => [parcelle.referenceCadastrale, rnbs]),
  );
  await page.route(
    (url) =>
      url.pathname.endsWith('/api/v1/referentiel/rnbs') &&
      rnbsByParcelle.has(url.searchParams.get('parcelle') ?? ''),
    (route) => {
      const reference = new URL(route.request().url()).searchParams.get('parcelle') ?? '';
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: rnbsByParcelle.get(reference) ?? [] }),
      });
    },
  );
  await page.evaluate(
    (list: (typeof siteParcelleMock)[]) => {
      const ng = (window as any).ng;
      const component = ng.getComponent(
        document.querySelector('ipper-creation-site-page'),
      );
      list.forEach((parcelle) => component._facade.addParcelle(parcelle));
      ng.applyChanges(component);
    },
    parcelles.map(({ parcelle }) => parcelle),
  );
}

/** Répond vide aux suggestions : la parcelle de test a la même référence que le cas nominal. */
async function mockSuggestionsVides(page: Page): Promise<void> {
  await page.route('**/api/v1/referentiel/adresses/suggestions*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        items: [],
        total: 0,
        proximiteParcelleTotal: 0,
        rattacheeRnbTotal: 0,
      }),
    }),
  );
}

/** Injecte une parcelle via la facade Angular (cf. injectParcelles) */
async function injectParcelle(
  page: Page,
  parcelle: typeof siteParcelleMock,
  rnbs: typeof siteRnbMock,
): Promise<void> {
  await injectParcelles(page, [{ parcelle, rnbs }]);
}

/**
 * Localise le bouton principal de progression de la création de site (scopé pour éviter les
 * doublons). À l'étape "Informations des bâtiments", tant qu'il reste des bâtiments à
 * renseigner, ce bouton s'appelle "Passer cette étape" au lieu de "Suivant" (même action :
 * il avance à l'étape suivante sans exiger de visiter les autres bâtiments un par un) ; on le
 * cible donc par sa position dans `.batiment-form-actions` plutôt que par son libellé.
 */
async function primaryStepButton(page: Page) {
  const root = page.locator('ipper-creation-site-page');
  const batimentActions = root.locator('.batiment-form-actions');
  return (await batimentActions.count()) > 0
    ? batimentActions.locator('button').first()
    : root.getByRole('button', { name: creationSite.buttonSuivant, exact: true });
}

/** Clique sur le bouton principal de progression de la création de site */
async function clickSuivant(page: Page): Promise<void> {
  const btn = await primaryStepButton(page);
  await expect(btn).toBeEnabled();
  await btn.click();
}

/**
 * Ferme l'overlay d'un actee-select-input après la sélection d'une option.
 * Un select simple se referme déjà au clic sur l'option : on attend d'abord sa fermeture,
 * et on ne clique sur le backdrop que s'il est toujours ouvert (un clic immédiat
 * pourrait viser un backdrop en train de disparaître et attendre qu'il réapparaisse).
 */
async function closeSelectOverlay(page: Page): Promise<void> {
  const backdrop = page.locator('.actee-select-input__backdrop');
  try {
    await expect(backdrop).toBeHidden({ timeout: 1000 });
  } catch {
    await backdrop.click();
    await expect(backdrop).toBeHidden();
  }
}

/** Sélectionne la première adresse dans le dropdown actee-select-input */
async function selectFirstAddressOption(page: Page): Promise<void> {
  // TODO a11y: actee-select ne lie pas le label à l'input. Après fix dans la lib actee, remplacer par getByLabel('Adresse principale du site')
  await page.locator(`#${creationSite.siteAdressSelectId}`).click();
  const item = page
    .getByRole('option')
    .filter({ hasText: '35' })
    .and(page.locator(':not([disabled])'));
  await item.scrollIntoViewIfNeeded();
  await item.click();
  await closeSelectOverlay(page);
}

/** Sélectionne un usage dans le dropdown actee-select-input par texte partiel */
async function selectUsageOption(page: Page, usageLabel: string): Promise<void> {
  // TODO a11y: actee-select ne lie pas le label à l'input. Après fix dans la lib actee, remplacer par getByLabel('Usage principal du site')
  await page.locator(`#${creationSite.siteUsageSelectId}`).click();
  const item = page
    .getByRole('option')
    .filter({ hasText: usageLabel })
    .and(page.locator(':not([disabled])'));
  await item.scrollIntoViewIfNeeded();
  await item.click();
  await closeSelectOverlay(page);
}

/** Navigue de l'étape 0 à l'étape 1 en injectant une parcelle */
async function goToStep1(page: Page): Promise<void> {
  await injectParcelle(page, siteParcelleMock, siteRnbMock);
  await expect(page.locator(creationSite.parcelleItem).first()).toBeVisible();
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape1StepLabel)).toBeVisible();
}

/** Navigue à l'étape 1 sans adresse suggérée pour les parcelles injectées. */
async function goToStep1SansAdresses(page: Page): Promise<void> {
  await mockSuggestionsVides(page);
  await injectParcelle(page, siteParcelleMock, siteRnbMockSansAdresse);
  await expect(page.locator(creationSite.parcelleItem).first()).toBeVisible();
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape1StepLabel)).toBeVisible();
}

/** Navigue de l'étape 0 à l'étape 3 (Informations des bâtiments) */
async function goToStep3(page: Page, sharedState: SharedState): Promise<void> {
  await goToStep2(page, sharedState);
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape3StepLabel)).toBeVisible();
}

/**
 * Renseigne la surface chauffée de chaque bâtiment de l'étape "Informations des bâtiments" :
 * `estChauffeRefroidi` vaut `true` par défaut, ce qui rend la surface chauffée obligatoire.
 */
async function fillSurfacesChauffees(page: Page): Promise<void> {
  const steps = page.locator('.batiments-stepper .stepper-list [role="button"]');
  const count = await steps.count();
  for (let i = 0; i < count; i++) {
    await steps.nth(i).click();
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee.
    const input = page
      .locator('actee-form-field')
      .filter({ hasText: creationSite.batimentSurfaceChauffeeLabel })
      .locator('input')
      .first();
    await input.fill(String(creationSite.batimentSurfaceChauffeeValue));
    await page.keyboard.press('Tab');
  }
}

/** Navigue de l'étape 0 à l'étape 4 (Récapitulatif) */
async function goToStep4(page: Page, sharedState: SharedState): Promise<void> {
  await goToStep3(page, sharedState);
  // Nom par défaut valide ('Bâtiment N'), seule la surface chauffée reste à renseigner
  await fillSurfacesChauffees(page);
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape4StepLabel)).toBeVisible();
}

/** Navigue de l'étape 0 à l'étape 2 en remplissant toutes les étapes précédentes */
async function goToStep2(page: Page, sharedState: SharedState): Promise<void> {
  const siteName = `Site E2E ${Date.now()}`;
  sharedState.siteName = siteName;

  // Étape 0 → 1
  await goToStep1(page);

  // Remplir les champs obligatoires de l'étape 1
  await page.getByLabel(creationSite.siteNameInput).first().fill(siteName);
  await selectFirstAddressOption(page);
  await selectUsageOption(page, 'Administratif');

  // Étape 1 → 2
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape2StepLabel)).toBeVisible();

  // Mémoriser le nombre de bâtiments initial pour l'assertion "un nouveau bâtiment apparaît"
  const initialCount: number = await page.evaluate(() => {
    const ng = (window as any).ng;
    const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
    return comp.rnbBuildingList().length;
  });
  sharedState.initialBuildingCount = initialCount;
}

// --- Navigation vers la création de site ---

Given("je navigue vers la création d'un site", async ({ page }) => {
  await page.getByLabel(ariaLabels.nav.linkSites).click();
  await expect(page).toHaveURL(new RegExp(sitesPage.urlPath));
  await page
    .getByRole('button', { name: ariaLabels.sites.addButton, exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(creationSite.urlPath));
});

// --- Étape 0 : Définition des parcelles ---

Then('le bouton "Suivant" de la création de site est désactivé', async ({ page }) => {
  // TODO a11y: scopé via ipper-creation-site-page car le panneau ipper-favorite-op-selection
  // contient aussi un bouton "Suivant". Ajouter aria-hidden="true" + inert sur ce panneau
  // quand il est fermé, puis supprimer le scope.
  const btn = await primaryStepButton(page);
  await expect(btn).toBeDisabled();
});

Then('le bouton "Suivant" de la création de site est activé', async ({ page }) => {
  const btn = await primaryStepButton(page);
  await expect(btn).toBeEnabled();
});

Then('la parcelle apparaît dans la liste de sélection', async ({ page }) => {
  await expect(page.locator(creationSite.parcelleItem).first()).toBeVisible();
});

When('je supprime la parcelle de la liste', async ({ page }) => {
  // TODO a11y: actee-button-link n'expose pas de rôle link natif. Fix requis dans la lib actee.
  // Après fix, remplacer par getByRole('link', { name: 'Supprimer' }) scopé sur parcelleItem.
  await page.locator(`${creationSite.parcelleItem} actee-button-link`).first().click();
});

Then('la liste de sélection est vide', async ({ page }) => {
  await expect(page.locator(creationSite.parcelleItem)).toHaveCount(0);
  await expect(page.getByText(creationSite.parcelleEmptyState)).toBeVisible();
});

When('je sélectionne deux parcelles sur la carte', async ({ page }) => {
  await injectParcelles(page, [
    { parcelle: siteParcelleMock, rnbs: siteRnbMock },
    { parcelle: siteParcelleMock2, rnbs: [] },
  ]);
  await expect(page.locator(creationSite.parcelleItem)).toHaveCount(2);
});

Then(
  'la liste de sélection contient {int} parcelles',
  async ({ page }, count: number) => {
    await expect(page.locator(creationSite.parcelleItem)).toHaveCount(count);
  },
);

// --- Étape 1 : Identification du site ---

Given("je suis à l'étape {string}", async ({ page, sharedState }, stepName: string) => {
  switch (stepName) {
    case 'Identification du site':
      await goToStep1(page);
      break;
    case 'Rationalisation des bâtiments':
      await goToStep2(page, sharedState);
      break;
    case 'Informations des bâtiments':
      await goToStep3(page, sharedState);
      break;
    case 'Récapitulatif':
      await goToStep4(page, sharedState);
      break;
    default:
      throw new Error(`Étape inconnue : "${stepName}"`);
  }
});

Given(
  'je suis à l\'étape "Identification du site" avec les champs {string} remplis',
  async ({ page }, autresChamps: string) => {
    await goToStep1(page);
    const fields = autresChamps.split(', ').map((f) => f.toLowerCase().trim());
    if (fields.includes('nom du site')) {
      await page.getByLabel(creationSite.siteNameInput).first().fill('Mon site test');
    }
    if (fields.includes('adresse principale')) {
      await selectFirstAddressOption(page);
    }
    if (fields.includes('usage')) {
      await selectUsageOption(page, 'Administratif');
    }
  },
);

When('je sélectionne la première adresse disponible', async ({ page }) => {
  await selectFirstAddressOption(page);
});

When("je sélectionne l'usage {string}", async ({ page }, usageLabel: string) => {
  await selectUsageOption(page, usageLabel);
});

When('je laisse le champ {string} sans valeur', async ({ page }, champ: string) => {
  if (champ === 'Nom du site') {
    // Saisir puis effacer pour rendre le contrôle dirty (condition requise pour afficher ER_002)
    const input = page.getByLabel(creationSite.siteNameInput).first();
    await input.fill('x');
    await input.fill('');
    await input.press('Tab');
  } else if (champ === 'Nom du bâtiment') {
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Après fix, remplacer par getByLabel('Nom du bâtiment')
    const fieldContainer = page
      .locator('actee-form-field')
      .filter({ has: page.locator('label', { hasText: 'Nom du bâtiment' }) });
    const input = fieldContainer.locator('input').first();
    await input.fill('x');
    await input.fill('');
    await input.press('Tab');
  } else {
    // Pour les selects (actee-select-input), on marque le contrôle dirty via Angular
    // car il n'y a pas d'interaction UI permettant de "vider" un champ déjà vide
    const controlName =
      champ === 'Adresse principale' ? 'adressePrincipale' : 'usagePrincipal';
    // TODO a11y: supprimer page.evaluate une fois que actee-select-input émet un événement
    // touched/dirty sur interaction, permettant de déclencher la validation nativement
    await page.evaluate((name: string) => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-identification-site'));
      comp.form()[name]().markAsDirty();
      // Hors NgZone : force le rendu du message d'erreur (cf. injectParcelles)
      ng.applyChanges(comp);
    }, controlName);
  }
});

Then(
  "l'erreur {string} est affichée sur le champ {string}",
  async ({ page }, errorCode: string, fieldLabel: string) => {
    const errorText = errorMessagePrefix(errorCode);
    // Scope sur l'actee-form-field qui contient le label du champ
    // hasText fait un match partiel : "Adresse principale" matche "Adresse principale du site"
    const formField = page.locator('actee-form-field').filter({
      has: page.locator('label', { hasText: fieldLabel }),
    });
    await expect(formField.locator('actee-error-message')).toBeVisible();
    await expect(formField.locator('actee-error-message')).toContainText(errorText);
  },
);

// --- Étape 1 : Identification du site (sans adresses disponibles) ---

Given(
  'je suis à l\'étape "Identification du site" avec une parcelle sans adresses',
  async ({ page }) => {
    await goToStep1SansAdresses(page);
  },
);

Given(
  'je suis à l\'étape "Identification du site" avec deux parcelles sans adresses',
  async ({ page }) => {
    await mockSuggestionsVides(page);
    await injectParcelles(page, [
      { parcelle: siteParcelleMock, rnbs: siteRnbMockSansAdresse },
      { parcelle: siteParcelleMock2, rnbs: siteRnbMockSansAdresse },
    ]);
    await expect(page.locator(creationSite.parcelleItem)).toHaveCount(2);
    await clickSuivant(page);
    await expect(currentTunnelStep(page, creationSite.etape1StepLabel)).toBeVisible();
  },
);

Then("la saisie manuelle d'adresse est proposée", async ({ page }) => {
  await page.locator(`#${creationSite.siteAdressSelectId}`).click();
  await expect(page.getByText('Aucune adresse trouvée')).toBeVisible();
  await expect(
    page.getByRole('button', { name: "Saisir l'adresse manuellement" }),
  ).toBeVisible();
});

// --- Étape 2 : Rationalisation des bâtiments ---

Given(
  'je suis à l\'étape "Rationalisation des bâtiments" avec au moins deux bâtiments',
  async ({ page, sharedState }) => {
    await goToStep2(page, sharedState);
    const buildingCount: number = await page.evaluate(() => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      return comp.rnbBuildingList().length;
    });
    if (buildingCount < 2) {
      // Ajouter un second bâtiment via la facade si l'auto-groupement n'en a créé qu'un
      await page.evaluate(() => {
        const ng = (window as any).ng;
        const comp = ng.getComponent(
          document.querySelector('ipper-definition-batiments'),
        );
        comp.addBuilding();
      });
      await expect(page.locator(creationSite.buildingWrapper)).toHaveCount(2);
    }
    // Mémoriser le compte initial (peut avoir changé si on a ajouté un bâtiment)
    sharedState.initialBuildingCount = await page.evaluate(() => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      return comp.rnbBuildingList().length;
    });
  },
);

Given(
  'le bâtiment {string} contient au moins un RNB',
  async ({ page }, buildingName: string) => {
    const idx = parseInt(buildingName.replace('Bâtiment ', ''), 10) - 1;
    const rnbCount: number = await page.evaluate((index: number) => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      return comp.rnbBuildingList()[index]?.features.length ?? 0;
    }, idx);
    expect(rnbCount).toBeGreaterThan(0);
  },
);

Then('au moins un bâtiment est affiché dans la liste de groupement', async ({ page }) => {
  await expect(page.locator(creationSite.buildingWrapper).first()).toBeVisible();
});

When(
  'je glisse le premier RNB du bâtiment {string} vers le bâtiment {string}',
  async ({ page, sharedState }, fromBuilding: string, toBuilding: string) => {
    const fromIdx = parseInt(fromBuilding.replace('Bâtiment ', ''), 10) - 1;
    const toIdx = parseInt(toBuilding.replace('Bâtiment ', ''), 10) - 1;
    const rnbId: string | null = await page.evaluate(
      ({ from, to }: { from: number; to: number }) => {
        const ng = (window as any).ng;
        const comp = ng.getComponent(
          document.querySelector('ipper-definition-batiments'),
        );
        const list = comp.rnbBuildingList();
        const rnbId = list[from]?.features[0]?.properties.id ?? null;
        if (rnbId) {
          const targetId = list[to]?.id;
          if (targetId) comp.moveRnbTo(rnbId, targetId);
        }
        return rnbId;
      },
      { from: fromIdx, to: toIdx },
    );
    if (!rnbId) throw new Error(`Aucun RNB trouvé dans le bâtiment ${fromBuilding}`);
    sharedState.lastMovedRnbId = rnbId;
  },
);

Then(
  'le RNB apparaît dans le bâtiment {string}',
  async ({ page, sharedState }, buildingName: string) => {
    const rnbId = sharedState.lastMovedRnbId as string;
    const idx = parseInt(buildingName.replace('Bâtiment ', ''), 10) - 1;
    const isInBuilding: boolean = await page.evaluate(
      ({ index, rnb }: { index: number; rnb: string }) => {
        const ng = (window as any).ng;
        const comp = ng.getComponent(
          document.querySelector('ipper-definition-batiments'),
        );
        return (
          comp
            .rnbBuildingList()
            [index]?.features.some((f: any) => f.properties.id === rnb) ?? false
        );
      },
      { index: idx, rnb: rnbId },
    );
    expect(isInBuilding).toBe(true);
  },
);

Then(
  "le RNB n'apparaît plus dans le bâtiment {string}",
  async ({ page, sharedState }, buildingName: string) => {
    const rnbId = sharedState.lastMovedRnbId as string;
    const idx = parseInt(buildingName.replace('Bâtiment ', ''), 10) - 1;
    const isInBuilding: boolean = await page.evaluate(
      ({ index, rnb }: { index: number; rnb: string }) => {
        const ng = (window as any).ng;
        const comp = ng.getComponent(
          document.querySelector('ipper-definition-batiments'),
        );
        return (
          comp
            .rnbBuildingList()
            [index]?.features.some((f: any) => f.properties.id === rnb) ?? false
        );
      },
      { index: idx, rnb: rnbId },
    );
    expect(isInBuilding).toBe(false);
  },
);

When(
  'je glisse un RNB du bâtiment {string} vers la zone {string}',
  async ({ page, sharedState }, fromBuilding: string, _zone: string) => {
    const fromIdx = parseInt(fromBuilding.replace('Bâtiment ', ''), 10) - 1;
    const rnbId: string = await page.evaluate((index: number) => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      const rnbId = comp.rnbBuildingList()[index]?.features[0]?.properties.id;
      if (rnbId) comp.moveRnbTo(rnbId, 'dissociated');
      return rnbId;
    }, fromIdx);
    sharedState.lastMovedRnbId = rnbId;
  },
);

Then(
  'le RNB apparaît dans la liste des RNBs dissociés',
  async ({ page, sharedState }) => {
    const rnbId = sharedState.lastMovedRnbId as string;
    const isInDissociated: boolean = await page.evaluate((rnb: string) => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      return comp.dissociatedRnbList().some((f: any) => f.properties.id === rnb);
    }, rnbId);
    expect(isInDissociated).toBe(true);
  },
);

Then('un nouveau bâtiment apparaît dans la liste', async ({ page, sharedState }) => {
  const expected = ((sharedState.initialBuildingCount as number) ?? 0) + 1;
  await expect(page.locator(creationSite.buildingWrapper)).toHaveCount(expected);
  // Mémoriser l'index du nouveau bâtiment pour les steps suivants
  sharedState.newBuildingIndex = expected - 1;
});

When(
  "je clique sur l'icône de renommage de ce bâtiment",
  async ({ page, sharedState }) => {
    const idx = sharedState.newBuildingIndex as number;
    await page
      .locator(creationSite.buildingWrapper)
      .nth(idx)
      .getByRole('button', { name: 'Editer le bâtiment' })
      .click();
  },
);

When(
  'je saisis {string} dans la modale de renommage',
  async ({ page }, value: string) => {
    // Le role="dialog" est sur .modal à l'intérieur du modal-wrapper (position: fixed).
    // ipper-modal lui-même est un élément hôte sans dimensions CSS → considéré "hidden" par Playwright.
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const input = dialog.locator('input').first();
    await input.clear();
    await input.fill(value);
  },
);

When('je confirme le renommage', async ({ page }) => {
  await page
    .getByRole('button', { name: creationSite.renameModalConfirmButton, exact: true })
    .click();
});

Then("le bâtiment s'appelle {string} dans la liste", async ({ page }, name: string) => {
  await expect(
    page.locator(creationSite.buildingName).filter({ hasText: name }).first(),
  ).toBeVisible();
});

When(
  "je clique sur l'icône de suppression du bâtiment {string}",
  async ({ page }, buildingName: string) => {
    const wrapper = page.locator(creationSite.buildingWrapper).filter({
      has: page.locator(creationSite.buildingName, { hasText: buildingName }),
    });
    await wrapper.getByRole('button', { name: 'Supprimer le bâtiment' }).click();
  },
);

When('je confirme la suppression dans la modale', async ({ page }) => {
  // Scopé au dialog : le libellé du bouton de confirmation ("Supprimer le bâtiment")
  // est identique à l'aria-label des icônes de suppression restées dans le DOM
  // derrière la modale, donc une recherche non scopée matche plusieurs éléments.
  await page
    .getByRole('dialog')
    .getByRole('button', { name: creationSite.deleteModalConfirmButton, exact: true })
    .click();
});

Then(
  "le bâtiment {string} n'existe plus dans la liste",
  async ({ page }, name: string) => {
    await expect(
      page.locator(creationSite.buildingName).filter({ hasText: name }),
    ).toHaveCount(0);
  },
);

Then(
  'les RNBs du bâtiment supprimé sont présents dans la zone {string}',
  async ({ page }, _zone: string) => {
    // deleteFeatureList() déplace les RNBs du bâtiment supprimé vers la liste dissociée
    const dissociatedCount: number = await page.evaluate(() => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      return comp.dissociatedRnbList().length;
    });
    expect(dissociatedCount).toBeGreaterThan(0);
  },
);

Then('la modale de validation de répartition est affichée', async ({ page }) => {
  await expect(page.getByText(creationSite.validateRepartitionModalTitle)).toBeVisible();
  // Fermer la modale pour permettre la suite du scénario
  await page
    .getByRole('button', { name: creationSite.validateRepartitionModalDismissButton })
    .click();
});

Then("je reste à l'étape {string}", async ({ page }, stepName: string) => {
  switch (stepName) {
    case 'Rationalisation des bâtiments':
      await expect(currentTunnelStep(page, creationSite.etape2StepLabel)).toBeVisible();
      break;
    case 'Identification du site':
      await expect(currentTunnelStep(page, creationSite.etape1StepLabel)).toBeVisible();
      break;
    default:
      throw new Error(`Étape inconnue pour vérification : "${stepName}"`);
  }
});

When(
  'je glisse un RNB dissocié vers ce nouveau bâtiment',
  async ({ page, sharedState }) => {
    await page.evaluate((knownIndex: number | undefined) => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      const list = comp.rnbBuildingList();
      const newIdx = knownIndex ?? list.length - 1;
      const newBuildingId = list[newIdx]?.id;
      if (!newBuildingId) throw new Error(`Aucun bâtiment à l'index ${newIdx}`);
      // Cas 1 : il y a déjà un RNB dissocié → le déplacer directement
      const dissociated = comp.dissociatedRnbList();
      if (dissociated.length > 0) {
        comp.moveRnbTo(dissociated[0].properties.id, newBuildingId);
        return;
      }
      // Cas 2 : aucun RNB dissocié → dissocier depuis un bâtiment avec ≥2 RNBs
      // pour ne pas laisser ce bâtiment vide (ce qui déclencherait à nouveau l'erreur de validation)
      const richBuilding = list.find(
        (b: any, i: number) => i !== newIdx && b.features.length >= 2,
      );
      if (richBuilding) {
        comp.moveRnbTo(richBuilding.features[0].properties.id, 'dissociated');
        const freshDissociated = comp.dissociatedRnbList();
        if (freshDissociated.length > 0) {
          comp.moveRnbTo(freshDissociated[0].properties.id, newBuildingId);
          return;
        }
      }
      // Fallback : prendre depuis n'importe quel bâtiment non vide (dernier recours)
      const sourceBuilding = list.find(
        (b: any, i: number) => i !== newIdx && b.features.length > 0,
      );
      if (sourceBuilding) {
        comp.moveRnbTo(sourceBuilding.features[0].properties.id, newBuildingId);
      }
    }, sharedState.newBuildingIndex);
  },
);

Then("l'étape courante est {string}", async ({ page }, stepName: string) => {
  switch (stepName) {
    case 'Identification du site':
      await expect(currentTunnelStep(page, creationSite.etape1StepLabel)).toBeVisible();
      break;
    case 'Rationalisation des bâtiments':
      await expect(currentTunnelStep(page, creationSite.etape2StepLabel)).toBeVisible();
      break;
    case 'Informations des bâtiments':
      await expect(currentTunnelStep(page, creationSite.etape3StepLabel)).toBeVisible();
      break;
    case 'Récapitulatif':
      await expect(currentTunnelStep(page, creationSite.etape4StepLabel)).toBeVisible();
      break;
    default:
      throw new Error(`Étape inconnue : "${stepName}"`);
  }
});

When('je déplace manuellement un RNB vers un autre bâtiment', async ({ page }) => {
  await page.evaluate(() => {
    const ng = (window as any).ng;
    const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
    const list = comp.rnbBuildingList();
    if (list.length >= 2 && list[0].features.length > 0) {
      comp.moveRnbTo(list[0].features[0].properties.id, list[1].id);
    } else if (list.length === 1 && list[0].features.length > 0) {
      comp.moveRnbTo(list[0].features[0].properties.id, 'dissociated');
    }
  });
});

When('je confirme dans la modale de réinitialisation', async ({ page }) => {
  // TODO a11y: scopé via getByRole('dialog') car le bouton "Réinitialiser la répartition"
  // existe aussi sur la page (actee-button-link). Après ajout de aria-hidden/inert sur la page
  // quand la modale est ouverte, supprimer le scope.
  await page
    .getByRole('dialog')
    .getByRole('button', { name: creationSite.resetModalConfirmButton })
    .click();
});

Then('les bâtiments sont recalculés automatiquement par contiguïté', async ({ page }) => {
  // Après réinitialisation, hydrateBatiments() regroupe les RNBs par contiguïté.
  // Tous les RNBs sont réassociés à des bâtiments → liste dissociée vide.
  await expect(page.locator(creationSite.buildingWrapper).first()).toBeVisible();
  await expect(page.getByText(creationSite.dissociatedEmptyState)).toBeVisible();
});

Then(
  'le champ {string} contient la valeur précédemment saisie',
  async ({ page, sharedState }, champ: string) => {
    const valeur = sharedState['siteName'] as string;
    switch (champ) {
      case 'Nom du site':
        await expect(page.getByLabel(creationSite.siteNameInput).first()).toHaveValue(
          valeur,
        );
        break;
      default:
        throw new Error(`Champ inconnu : "${champ}"`);
    }
  },
);

Then(
  'le champ {string} contient {string}',
  async ({ page }, champ: string, valeur: string) => {
    switch (champ) {
      case 'Nom du site':
        await expect(page.getByLabel(creationSite.siteNameInput).first()).toHaveValue(
          valeur,
        );
        break;
      case 'Nom du bâtiment': {
        const fieldContainer = page
          .locator('actee-form-field')
          .filter({ hasText: 'Nom du bâtiment' });
        await expect(fieldContainer.locator('input').first()).toHaveValue(valeur);
        break;
      }
      default:
        throw new Error(`Champ inconnu : "${champ}"`);
    }
  },
);
// TODO a11y: actee-button-link n'expose pas de rôle link natif. Après fix dans la lib actee,
// remplacer par un step dédié utilisant getByRole('link', { name: creationSite.modifyParcellesButton })

When('je sélectionne une deuxième parcelle sur la carte', async ({ page }) => {
  // Injecte une seconde parcelle avec une adresse distincte (rue Rabelais vs rue Mirabeau)
  await injectParcelle(page, siteParcelleMock2, siteRnbMock2);
  await expect(page.locator(creationSite.parcelleItem)).toHaveCount(2);
});

Then("l'usage {string} est sélectionné", async ({ page }, usageLabel: string) => {
  // TODO a11y: actee-select ne lie pas le label à l'input. Après fix, remplacer par getByLabel(...)
  await expect(page.locator(`#${creationSite.siteUsageSelectId}`)).toContainText(
    usageLabel,
  );
});

Then(
  'la liste des adresses disponibles contient des adresses des deux parcelles',
  async ({ page }) => {
    // TODO a11y: actee-select ne lie pas le label à l'input. Après fix, remplacer par getByLabel(...)
    await page.locator(`#${creationSite.siteAdressSelectId}`).click();
    // siteRnbMock → adresse "35 rue mirabeau" ; siteRnbMock2 → adresse "10 rue rabelais"
    const mirabeau = page.getByRole('option').filter({ hasText: '35' });
    const rabelais = page.getByRole('option').filter({ hasText: 'rabelais' });
    await expect(mirabeau.first()).toBeVisible();
    await expect(rabelais.first()).toBeVisible();
    // Fermer le dropdown
    await page.keyboard.press('Escape');
  },
);

When('je sélectionne une parcelle sur la carte', async ({ page }) => {
  // Injecter la parcelle programmatiquement via la facade Angular (bypass map interaction)
  // Le clic sur le canvas MapLibre n'est pas fiable (timing tuiles vector, coordonnées pixel)
  await injectParcelle(page, siteParcelleMock, siteRnbMock);

  // Vérifier que la parcelle apparaît dans le panel gauche
  await expect(page.locator('.parcelle')).toBeVisible();
});

When('je clique sur le bouton Précédent de la création de site', async ({ page }) => {
  // TODO a11y: scopé via ipper-creation-site-page car le tutoriel (ipper-modal) contient aussi
  // un bouton "Précédent". Après ajout de aria-hidden/inert sur la modale quand elle est fermée,
  // remplacer par page.getByRole('button', { name: 'Précédent' }).
  const btn = page
    .locator('ipper-creation-site-page')
    .getByRole('button', { name: 'Précédent' });
  await expect(btn).toBeVisible();
  await btn.click();
});

When('je clique sur le bouton Suivant de la création de site', async ({ page }) => {
  await clickSuivant(page);
});

// --- Navigation site → bâtiment ---

When('je clique sur le premier site dans le tableau', async ({ page }) => {
  const firstSiteRow = page
    .getByLabel(sitesPage.tableBodyRows, { exact: true })
    .locator('tbody')
    .getByRole('row')
    .first();
  await expect(firstSiteRow).toBeVisible();
  await firstSiteRow.locator('.select-site').click();
});

Then("je suis sur la page d'identité du site", async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(identiteSite.urlPath));
  // Attendre que la liste des bâtiments soit chargée
  // TODO a11y: ipper-batiment-card utilise un <div role="button"> au lieu de <button>.
  // Fix requis dans le composant (utiliser <button>). Après fix, remplacer par getByRole('button', { name: /Bâtiment/ })
  await expect(page.locator('ipper-batiment-card [role="button"]').first()).toBeVisible();
});

Then(
  'le site créé est visible dans le tableau des sites',
  async ({ page, sharedState }) => {
    await expect(page).toHaveURL(new RegExp(sitesPage.urlPath));
    await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();
    await expect(siteNameCell(page, sharedState.siteName!)).toBeVisible();
  },
);

// ─── Création complète — parcours ─────────────────────────────────────────────

Then("l'écran de succès est affiché", async ({ page }) => {
  await expect(page.getByText(creationSite.successMessage)).toBeVisible();
});

Then(
  'le site {string} est visible dans le tableau des sites',
  async ({ page }, siteName: string) => {
    await expect(page).toHaveURL(new RegExp(sitesPage.urlPath));
    await expect(page.getByLabel(sitesPage.dataTable, { exact: true })).toBeVisible();
    const btn = siteNameCell(page, siteName);
    await expect(btn).toBeVisible();
    await btn.click();
    await expect(page).toHaveURL(new RegExp(identiteSite.urlPath));
    const url = page.url();
    const match = url.match(/\/sites\/([^/]+)\/identite/);
    if (!match)
      throw new Error(`Impossible d'extraire l'ID du site depuis l'URL : ${url}`);
    appendTestData(match[1], siteName);
  },
);

When(
  'je sélectionne {string} pour le champ {string}',
  async ({ page }, value: string, fieldLabel: string) => {
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id du contrôle.
    // Après fix dans la lib actee, remplacer par getByLabel(fieldLabel).
    const fieldContainer = page.locator('actee-form-field').filter({
      has: page.locator('label', { hasText: fieldLabel }),
    });

    // actee-radio-group (ex: Chauffé et/ou refroidi — Oui/Non)
    const radioGroup = fieldContainer.locator('actee-radio-group');
    if ((await radioGroup.count()) > 0) {
      // TODO a11y: actee-radio n'associe pas son libellé à l'input (pas de <label for>) et
      // n'écoute le clic que sur l'input : cliquer sur le libellé ne sélectionne rien.
      // Après fix dans la lib actee, remplacer par getByRole('radio', { name: value }).
      const radio = radioGroup
        .locator('actee-radio')
        .filter({ hasText: value })
        .first()
        .locator('input[type="radio"]');
      await radio.click();
      await expect(radio).toBeChecked();
      return;
    }

    // actee-select-input (dropdown)
    await fieldContainer.locator('actee-select-input button').first().click();
    const item = page
      .getByRole('option')
      .filter({ hasText: value })
      .and(page.locator(':not([disabled])'));
    await item.scrollIntoViewIfNeeded();
    await item.click();
    await closeSelectOverlay(page);
  },
);

When(
  'je saisis {string} dans le champ {string} pour le bâtiment {int}',
  async ({ page }, value: string, fieldLabel: string, batimentIndex: number) => {
    // Navigue vers le bâtiment demandé dans la sidebar puis remplit le champ
    const sidebarItem = page
      .locator('.batiments-stepper')
      .getByRole('button', { name: `Bâtiment ${batimentIndex}`, exact: true });
    await sidebarItem.scrollIntoViewIfNeeded();
    await sidebarItem.click();
    // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee.
    const fieldContainer = page
      .locator('actee-form-field')
      .filter({ hasText: fieldLabel });
    const input = fieldContainer.locator('input').first();
    await input.scrollIntoViewIfNeeded();
    await input.click();
    await input.fill(value);
    await page.keyboard.press('Tab');
  },
);

Then(
  "le récapitulatif affiche l'usage {string} et le bâtiment {string}",
  async ({ page }, usage: string, batimentNom: string) => {
    await expect(currentTunnelStep(page, creationSite.etape4StepLabel)).toBeVisible();
    const cardSite = page.locator('.card-site');
    await expect(cardSite).toContainText(usage);
    const firstAccordeon = page
      .locator('ipper-recapitulatif-batiments actee-accordeon')
      .first();
    await expect(firstAccordeon.locator('actee-accordeon-header')).toContainText(
      batimentNom,
    );
  },
);

When('je modifie le nom du bâtiment en {string}', async ({ page }, newName: string) => {
  // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee.
  const fieldContainer = page.locator('actee-form-field').filter({
    has: page.locator('label', { hasText: 'Nom du bâtiment' }),
  });
  const input = fieldContainer.locator('input').first();
  await input.scrollIntoViewIfNeeded();
  await input.clear();
  await input.fill(newName);
  await page.keyboard.press('Tab');
});

When("je modifie l'usage en {string}", async ({ page }, usageLabel: string) => {
  await selectUsageOption(page, usageLabel);
});

When(
  "je sauvegarde l'identifiant du site créé pour le nettoyage",
  async ({ page, sharedState }) => {
    await expect(page).toHaveURL(new RegExp(identiteSite.urlPath));
    const url = page.url();
    const match = url.match(/\/sites\/([^/]+)\/identite/);
    if (!match)
      throw new Error(`Impossible d'extraire l'ID du site depuis l'URL : ${url}`);
    appendTestData(match[1], sharedState.siteName!);
  },
);

// --- Étape 3 : Informations des bâtiments ---

Given(
  'je suis à l\'étape "Informations des bâtiments" avec au moins deux bâtiments',
  async ({ page, sharedState }) => {
    await goToStep2(page, sharedState);
    // Garantir au moins 2 bâtiments (l'auto-groupement d'un seul RNB n'en crée qu'un)
    const buildingCount: number = await page.evaluate(() => {
      const ng = (window as any).ng;
      const comp = ng.getComponent(document.querySelector('ipper-definition-batiments'));
      return comp.rnbBuildingList().length;
    });
    if (buildingCount < 2) {
      await page.evaluate(() => {
        const ng = (window as any).ng;
        const comp = ng.getComponent(
          document.querySelector('ipper-definition-batiments'),
        );
        comp.addBuilding();
      });
      await expect(page.locator(creationSite.buildingWrapper)).toHaveCount(2);
    }
    await clickSuivant(page);
    await expect(currentTunnelStep(page, creationSite.etape3StepLabel)).toBeVisible();
  },
);

When('je renseigne la surface chauffée de chaque bâtiment', async ({ page }) => {
  await fillSurfacesChauffees(page);
});

When(
  'je clique sur {string} dans la sidebar',
  async ({ page }, batimentLabel: string) => {
    // La sidebar utilise role="button" avec aria-label="Bâtiment N" sur chaque item
    const item = page
      .locator('.batiments-stepper')
      .getByRole('button', { name: batimentLabel, exact: true });
    await item.scrollIntoViewIfNeeded();
    await item.click();
  },
);

Then(
  'le formulaire du bâtiment sélectionné porte le titre {string}',
  async ({ page }, batimentNom: string) => {
    // .form-title affiche le nom du bâtiment sélectionné
    await expect(page.locator('.form-title')).toContainText(batimentNom);
  },
);

Then(
  'les groupements de bâtiments sont identiques à ce qui avait été configuré',
  async ({ page, sharedState }) => {
    const expectedCount = sharedState.initialBuildingCount as number;
    await expect(page.locator(creationSite.buildingWrapper)).toHaveCount(expectedCount);
  },
);

Then(
  'le récapitulatif affiche {string} pour le premier bâtiment',
  async ({ page }, batimentNom: string) => {
    // Le récapitulatif liste les bâtiments dans des actee-accordeon
    const firstAccordeon = page
      .locator('ipper-recapitulatif-batiments actee-accordeon')
      .first();
    await expect(firstAccordeon.locator('actee-accordeon-header')).toContainText(
      batimentNom,
    );
  },
);

// --- Étape 4 : Récapitulatif ---

Then(
  "le nom du site, l'adresse, l'usage et les références cadastrales sont affichés",
  async ({ page, sharedState }) => {
    const cardSite = page.locator('.card-site');
    await expect(cardSite).toBeVisible();
    await expect(cardSite.locator('.site-name')).toContainText(sharedState.siteName!);
    await expect(cardSite).toContainText('Adresse du site');
    await expect(cardSite).toContainText('Usage principale du site');
    await expect(cardSite).toContainText('Références cadastrale');
  },
);

When("je clique sur l'accordéon du bâtiment", async ({ page }) => {
  const firstHeader = page
    .locator('ipper-recapitulatif-batiments actee-accordeon')
    .first()
    .locator('actee-accordeon-header');
  await firstHeader.click();
});

Then('les détails du bâtiment sont affichés', async ({ page }) => {
  const content = page
    .locator('ipper-recapitulatif-batiments actee-accordeon')
    .first()
    .locator('actee-accordeon-content');
  await expect(content).toBeVisible();
  await expect(content.getByText('Informations générales')).toBeVisible();
});

Given("l'API de création de site retourne une erreur", async ({ page }) => {
  // Intercepte le POST /api/v1/sites et retourne une erreur 500
  await page.route('**/api/v1/sites', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    } else {
      await route.continue();
    }
  });
});

Then("un message d'erreur est affiché", async ({ page }) => {
  // La facade appelle _notification.error() qui rend <actee-notification class="shown">
  await expect(page.locator('actee-notification.shown')).toBeVisible();
  await expect(page.getByText(creationSite.creationErrorDescription)).toBeVisible();
});

Then('je reste sur le récapitulatif', async ({ page }) => {
  await expect(currentTunnelStep(page, creationSite.etape4StepLabel)).toBeVisible();
});

// ─── Étape 5 : Écran de succès ────────────────────────────────────────────────

/** Réponse minimale pour mocker le POST /api/v1/sites */
const mockCreateSiteResponse = {
  id: 'mock-e2e-site-id',
  nom: 'Mock Site',
  opId: 'mock-op-id',
  adressePrincipale: { cleInteropBan: '123', label: '28 Rue Mirabeau', id: '123' },
  emprise: { type: 'MultiPolygon', coordinates: [] },
  estIncomplet: false,
  parcelles: [],
  pdls: [],
  surfaceTotale: 0,
  estVerifie: false,
  usagePrincipal: 'administratif',
  surfacesManquantes: 0,
  niveauHpe: 'non_renseigne',
  batiments: [],
};

/** Navigue jusqu'à l'écran de succès en mockant l'API de création */
async function goToSuccess(
  page: Page,
  sharedState: SharedState,
  siteName?: string,
): Promise<void> {
  const actualName = siteName ?? `Site E2E ${Date.now()}`;
  sharedState.siteName = actualName;

  // Étape 0 → 1
  await injectParcelle(page, siteParcelleMock, siteRnbMock);
  await expect(page.locator(creationSite.parcelleItem).first()).toBeVisible();
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape1StepLabel)).toBeVisible();

  // Étape 1 : remplir le formulaire
  await page.getByLabel(creationSite.siteNameInput).first().fill(actualName);
  await selectFirstAddressOption(page);
  await selectUsageOption(page, 'Administratif');
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape2StepLabel)).toBeVisible();

  // Étape 2 → 3
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape3StepLabel)).toBeVisible();

  // Étape 3 → 4 (récapitulatif)
  await fillSurfacesChauffees(page);
  await clickSuivant(page);
  await expect(currentTunnelStep(page, creationSite.etape4StepLabel)).toBeVisible();

  // Créer le site
  const btn = page
    .locator('ipper-creation-site-page')
    .getByRole('button', { name: creationSite.creerSiteButton });
  await btn.click();
  await expect(page.getByText(creationSite.successMessage)).toBeVisible();
}

Given(
  "j'ai créé le site {string} avec succès",
  async ({ page, sharedState }, siteName: string) => {
    await page.route('**/api/v1/sites', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(mockCreateSiteResponse),
        });
      } else {
        await route.continue();
      }
    });
    await goToSuccess(page, sharedState, siteName);
  },
);

Given("j'ai créé un site avec succès", async ({ page, sharedState }) => {
  await page.route('**/api/v1/sites', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(mockCreateSiteResponse),
      });
    } else {
      await route.continue();
    }
  });
  await goToSuccess(page, sharedState);
});

Then(
  "le nom {string} est affiché sur l'écran de succès",
  async ({ page }, siteName: string) => {
    await expect(page.locator('.creation-site-success-wrapper')).toContainText(siteName);
  },
);

Then(
  "je suis redirigé vers la page de création d'un PDL pour ce site",
  async ({ page }) => {
    await expect(page).toHaveURL(/creation-pdl/);
    await expect(page).toHaveURL(/selectedSiteId=mock-e2e-site-id/);
  },
);

Then('je suis redirigé vers la liste des sites', async ({ page }) => {
  await expect(page).toHaveURL(new RegExp(sitesPage.urlPath));
});
