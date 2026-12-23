import { test as teardown } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { TEST_DATA_PATH, type EditionPdlTestData } from './edition-pdl.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const SITES_API_URL = `${API_BASE_URL}/sites`;
const PDL_API_URL = `${API_BASE_URL}/pdls`;

teardown('cleanup edition-pdl data', async () => {
  if (!fs.existsSync(TEST_DATA_PATH)) return;

  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const { siteId, pdlId } = JSON.parse(
    fs.readFileSync(TEST_DATA_PATH, 'utf-8'),
  ) as EditionPdlTestData;

  const pdlResponse = await fetch(`${PDL_API_URL}/${pdlId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!pdlResponse.ok) {
    throw new Error(
      `DELETE ${PDL_API_URL}/${pdlId} failed: ${pdlResponse.status} ${await pdlResponse.text()}`,
    );
  }

  const siteResponse = await fetch(`${SITES_API_URL}/${siteId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!siteResponse.ok) {
    throw new Error(
      `DELETE ${SITES_API_URL}/${siteId} failed: ${siteResponse.status} ${await siteResponse.text()}`,
    );
  }

  fs.unlinkSync(TEST_DATA_PATH);
});
