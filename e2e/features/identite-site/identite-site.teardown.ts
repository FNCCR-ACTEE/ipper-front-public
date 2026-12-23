import { test as teardown } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { TEST_DATA_PATH, type IdentiteSiteTestData } from './identite-site.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const SITES_API_URL = `${API_BASE_URL}/sites`;

async function deleteSite(siteId: string, token: string): Promise<void> {
  const response = await fetch(`${SITES_API_URL}/${siteId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(
      `DELETE ${SITES_API_URL}/${siteId} failed: ${response.status} ${await response.text()}`,
    );
  }
}

teardown('cleanup identite-site data', async () => {
  if (!fs.existsSync(TEST_DATA_PATH)) return;

  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const { siteId, siteVerifieId, siteEditionId } = JSON.parse(
    fs.readFileSync(TEST_DATA_PATH, 'utf-8'),
  ) as IdentiteSiteTestData;

  await deleteSite(siteId, token);
  await deleteSite(siteVerifieId, token);
  await deleteSite(siteEditionId, token);

  fs.unlinkSync(TEST_DATA_PATH);
});
