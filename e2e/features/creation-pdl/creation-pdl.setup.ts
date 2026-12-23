import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { batimentsFixture } from '../batiments/batiments.fixtures';
import { createElectricitePdl } from '../tableau-pdl/tableau-pdl.fixtures';
import { TEST_DATA_PATH, type CreationPdlTestData } from './creation-pdl.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const SITES_API_URL = `${API_BASE_URL}/sites`;
const OP_ID = batimentsFixture.opId;

setup('seed creation-pdl data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const response = await fetch(SITES_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...batimentsFixture,
      nom: 'e2e-creation-pdl',
    }),
  });

  if (!response.ok) {
    throw new Error(`POST ${SITES_API_URL} failed: ${response.status} ${await response.text()}`);
  }

  const { id: siteId } = (await response.json()) as { id: string };

  const { id: pdlId, pdlIdentifier } = await createElectricitePdl(token, OP_ID, siteId);

  const testData: CreationPdlTestData = {
    siteId,
    pdls: [],
    existingPdl: { pdlId, pdlIdentifier, energyType: 'Électricité' },
  };
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(testData, null, 2));
});
