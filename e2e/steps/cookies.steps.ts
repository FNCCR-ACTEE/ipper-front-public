import { createBdd } from 'playwright-bdd';
import { test, expect } from '../support/fixtures';
import { url, cookies, cookiePolicyPage } from '../support/selectors';

const { Given, When, Then } = createBdd(test);

/**
 * Supprime la mock route tarteaucitron posée par authenticatedPage
 * et navigue vers l'application pour que tarteaucitron se charge réellement.
 */
async function loadAppWithRealTarteaucitron(page: import('@playwright/test').Page): Promise<void> {
  await page.unroute('**/tarteaucitron.io/**');
  await page.goto(url.root);
  await expect(page).toHaveURL(new RegExp(url.appPath));
}

/**
 * Attend que tarteaucitron soit entièrement initialisé (services enregistrés)
 * avant d'appeler respondAll, qui itère sur les services.
 */
async function waitForTarteaucitronReady(page: import('@playwright/test').Page): Promise<void> {
  await page.waitForFunction(() => {
    const tac = (window as any).tarteaucitron;
    return (
      tac !== undefined &&
      tac.services !== undefined &&
      Object.keys(tac.services).length > 0
    );
  });
}

// ─── Given ───────────────────────────────────────────────────────────────────

Given('je navigue vers l\'application sans consentement cookies préalable', async ({ page }) => {
  await loadAppWithRealTarteaucitron(page);
});

Given('la bannière de gestion des cookies est affichée', async ({ page }) => {
  await loadAppWithRealTarteaucitron(page);
  await expect(page.locator(cookies.root)).toBeVisible();
});

Given('j\'ai accepté tous les cookies', async ({ page }) => {
  await loadAppWithRealTarteaucitron(page);
  await waitForTarteaucitronReady(page);
  await page.evaluate(() => {
    (window as any).tarteaucitron.userInterface.respondAll(true);
  });
  await expect(page.locator(cookies.root)).toBeHidden({ timeout: 10000 });
});

Given('je navigue vers la page de politique des cookies', async ({ page }) => {
  await page.goto(cookiePolicyPage.urlPath);
  await expect(page.getByRole('heading', { name: cookiePolicyPage.heading, level: 1 })).toBeVisible();
});

// ─── When ────────────────────────────────────────────────────────────────────

When('je clique sur "Tout accepter" dans la bannière cookies', async ({ page }) => {
  await waitForTarteaucitronReady(page);
  await page.evaluate(() => {
    (window as any).tarteaucitron.userInterface.respondAll(true);
  });
});

When('je clique sur "Tout refuser" dans la bannière cookies', async ({ page }) => {
  await waitForTarteaucitronReady(page);
  await page.evaluate(() => {
    (window as any).tarteaucitron.userInterface.respondAll(false);
  });
});

When('je recharge la page', async ({ page }) => {
  await page.reload();
});

// ─── Then ────────────────────────────────────────────────────────────────────

Then('la bannière de gestion des cookies est visible', async ({ page }) => {
  await expect(page.locator(cookies.root)).toBeVisible();
});

Then('la bannière de gestion des cookies n\'est plus visible', async ({ page }) => {
  await expect(page.locator(cookies.root)).toBeHidden({ timeout: 10000 });
});

Then('la bannière de gestion des cookies ne s\'affiche pas', async ({ page }) => {
  await expect(page.locator(cookies.root)).toBeHidden({ timeout: 10000 });
});

Then('la page de politique de cookies est affichée', async ({ page }) => {
  await expect(page.getByRole('heading', { name: cookiePolicyPage.heading, level: 1 })).toBeVisible();
});

Then('le bouton {string} est présent', async ({ page }, buttonText: string) => {
  await expect(page.getByRole('button', { name: buttonText })).toBeVisible();
});

Then('le panneau de gestion des cookies s\'ouvre', async ({ page }) => {
  // Le sélecteur #tarteaucitron correspond au panneau de gestion des services
  // ouvert via window.tarteaucitron.userInterface.openPanel().
  // À vérifier avec la version de tarteaucitron chargée en environnement de test.
  await expect(page.locator(cookies.panel)).toBeVisible();
});
