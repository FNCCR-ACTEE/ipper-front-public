import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { batimentsFixture, HPE_non_atteint, HPE_en_cours, HPE_atteint } from './batiments.fixtures';
import { TEST_DATA_PATH, type BatimentsTestData } from './batiments.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const SITES_API_URL = `${API_BASE_URL}/sites`;
const BATIMENTS_API_URL = `${API_BASE_URL}/batiments`;

async function patchBatimentHpe(
  batId: string,
  payload: object,
  token: string,
): Promise<void> {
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

setup('seed batiments data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  // 1. Créer le site avec ses bâtiments
  const siteResponse = await fetch(SITES_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(batimentsFixture),
  });

  if (!siteResponse.ok) {
    throw new Error(
      `POST ${SITES_API_URL} failed: ${siteResponse.status} ${await siteResponse.text()}`,
    );
  }

  const siteData = (await siteResponse.json()) as {
    id: string;
    batiments: { id: string; nom: string }[];
  };

  const siteId = siteData.id;
  const batimentIds: Record<string, string> = {};
  for (const bat of siteData.batiments) {
    batimentIds[bat.nom] = bat.id;
  }

  // 2. Bâtiment 2 → HPE non atteint
  const bat2Id = batimentIds['Bâtiment 2'];
  await patchBatimentHpe(bat2Id, { id: bat2Id, ...HPE_non_atteint }, token);

  // 3. Bâtiment 3 → HPE en cours
  const bat3Id = batimentIds['Bâtiment 3'];
  await patchBatimentHpe(bat3Id, { id: bat3Id, hpe: HPE_en_cours.hpe }, token);

  // 5. Persister les données pour les tests et le teardown
  const testData: BatimentsTestData = { siteId, batimentIds };
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(testData, null, 2));
});
