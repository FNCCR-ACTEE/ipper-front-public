import { test as teardown } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { TEST_DATA_PATH, type TableauSitesTestData } from './tableau-sites.paths';
import { API_BASE_URL } from '../../support/api-base-url';
import { restoreFeatureFlag } from '../../support/feature-flags';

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

teardown('cleanup tableau-sites data', async () => {
  if (!fs.existsSync(TEST_DATA_PATH)) return;

  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const { siteAlphaId, siteBetaId, siteGammaId, inlineEditFlagWasEnabled } = JSON.parse(
    fs.readFileSync(TEST_DATA_PATH, 'utf-8'),
  ) as TableauSitesTestData;

  await deleteSite(siteAlphaId, token);
  await deleteSite(siteBetaId, token);
  await deleteSite(siteGammaId, token);
  await restoreFeatureFlag('siteTableInlineEdit', inlineEditFlagWasEnabled, token);

  fs.unlinkSync(TEST_DATA_PATH);
});
