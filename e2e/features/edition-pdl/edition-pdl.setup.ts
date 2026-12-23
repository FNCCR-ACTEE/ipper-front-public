import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { batimentsFixture } from '../batiments/batiments.fixtures';
import { createElectricitePdl } from '../tableau-pdl/tableau-pdl.fixtures';
import { TEST_DATA_PATH, type EditionPdlTestData } from './edition-pdl.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const SITES_API_URL = `${API_BASE_URL}/sites`;

const OP_ILE_DE_FRANCE = '237500079';

async function createSite(token: string, opId: string): Promise<string> {
  const response = await fetch(SITES_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...batimentsFixture, opId, nom: 'e2e-edition-pdl' }),
  });

  if (!response.ok) {
    throw new Error(`POST ${SITES_API_URL} failed: ${response.status} ${await response.text()}`);
  }

  const { id } = (await response.json()) as { id: string };
  return id;
}

setup('seed edition-pdl data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const siteId = await createSite(token, OP_ILE_DE_FRANCE);
  const { id: pdlId, pdlIdentifier } = await createElectricitePdl(token, OP_ILE_DE_FRANCE, siteId);

  const testData: EditionPdlTestData = { siteId, pdlId, pdlIdentifier };
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(testData, null, 2));
});
