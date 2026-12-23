import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import {
  siteAlphaPayload,
  siteBetaPayload,
  siteGammaPayload,
} from './tableau-sites.fixtures';
import { TEST_DATA_PATH, type TableauSitesTestData } from './tableau-sites.paths';
import { API_BASE_URL } from '../../support/api-base-url';
import { enableFeatureFlag } from '../../support/feature-flags';

const SITES_API_URL = `${API_BASE_URL}/sites`;
const BATIMENTS_API_URL = `${API_BASE_URL}/batiments`;

async function createSite(
  payload: object,
  token: string,
): Promise<{ id: string; batiments: { id: string }[] }> {
  const response = await fetch(SITES_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(
      `POST ${SITES_API_URL} failed: ${response.status} ${await response.text()}`,
    );
  }
  return response.json() as Promise<{ id: string; batiments: { id: string }[] }>;
}

async function patchBatimentHpe(
  batId: string,
  hpePayload: object,
  token: string,
): Promise<void> {
  const response = await fetch(`${BATIMENTS_API_URL}/${batId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ id: batId, ...hpePayload }),
  });
  if (!response.ok) {
    throw new Error(
      `PATCH ${BATIMENTS_API_URL}/${batId} failed: ${response.status} ${await response.text()}`,
    );
  }
}

async function verifySite(siteId: string, token: string): Promise<void> {
  const response = await fetch(`${SITES_API_URL}/${siteId}/verifier`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) {
    throw new Error(
      `PATCH ${SITES_API_URL}/${siteId} failed: ${response.status} ${await response.text()}`,
    );
  }
}

setup('seed tableau-sites data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const inlineEditFlagWasEnabled = await enableFeatureFlag('siteTableInlineEdit', token);

  const alpha = await createSite(siteAlphaPayload, token);
  const beta = await createSite(siteBetaPayload, token);
  const gamma = await createSite(siteGammaPayload, token);

  // Site alpha : HPE atteint sur tous les bâtiments, puis vérifié
  for (const bat of alpha.batiments) {
    await patchBatimentHpe(
      bat.id,
      { hpe: { niveauHpe: 'atteint', dateAtteinteHpe: '2026-04-02' } },
      token,
    );
  }
  await verifySite(alpha.id, token);

  // Site beta : HPE non atteint
  for (const bat of beta.batiments) {
    await patchBatimentHpe(bat.id, { hpe: { niveauHpe: 'non_atteint' } }, token);
  }

  const testData: TableauSitesTestData = {
    siteAlphaId: alpha.id,
    siteBetaId: beta.id,
    siteGammaId: gamma.id,
    inlineEditFlagWasEnabled,
  };
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(testData, null, 2));
});
