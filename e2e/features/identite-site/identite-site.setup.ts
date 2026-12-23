import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { HPE_non_atteint } from '../batiments/batiments.fixtures';
import { identiteSiteFixture, identiteSiteVerifieFixture, identiteSiteEditionFixture } from './identite-site.fixtures';
import { TEST_DATA_PATH, type IdentiteSiteTestData } from './identite-site.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const SITES_API_URL = `${API_BASE_URL}/sites`;
const BATIMENTS_API_URL = `${API_BASE_URL}/batiments`;

async function patchBatimentHpe(batId: string, payload: object, token: string): Promise<void> {
  const response = await fetch(`${BATIMENTS_API_URL}/${batId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      `PATCH ${BATIMENTS_API_URL}/${batId} failed: ${response.status} ${await response.text()}`,
    );
  }
}

async function createSite(
  payload: object,
  token: string,
): Promise<{ id: string; batiments: { id: string; nom: string }[] }> {
  const response = await fetch(SITES_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`POST ${SITES_API_URL} failed: ${response.status} ${await response.text()}`);
  }

  return response.json() as Promise<{ id: string; batiments: { id: string; nom: string }[] }>;
}

async function verifySite(siteId: string, token: string): Promise<void> {
  const response = await fetch(`${SITES_API_URL}/${siteId}/verifier`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    }
  });

  if (!response.ok) {
    throw new Error(
      `PATCH ${SITES_API_URL}/${siteId} failed: ${response.status} ${await response.text()}`,
    );
  }
}

setup('seed identite-site data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  // 1. Site principal (avec champs manquants sur Bâtiment 1)
  const { id: siteId } = await createSite(identiteSiteFixture, token);

  // 2. Site vérifié (tous les champs complets)
  const { id: siteVerifieId, batiments: siteVerifieBatiments } = await createSite(identiteSiteVerifieFixture, token);

  for (const bat of siteVerifieBatiments) {
    await patchBatimentHpe(bat.id, { id: bat.id, ...HPE_non_atteint }, token);
  }

  // 3. Site dédié aux tests d'édition (adresses complètes, PATCH valide)
  const { id: siteEditionId } = await createSite(identiteSiteEditionFixture, token);

  const testData: IdentiteSiteTestData = { siteId, siteVerifieId, siteEditionId };
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(testData, null, 2));
});
