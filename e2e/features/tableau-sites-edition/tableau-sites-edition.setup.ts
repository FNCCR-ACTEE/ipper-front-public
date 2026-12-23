import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { API_BASE_URL } from '../../support/api-base-url';
import { enableFeatureFlag } from '../../support/feature-flags';
import {
  siteASupprimerPayload,
  siteCompletPayload,
  siteEditionPayload,
  siteIncompletPayload,
} from './tableau-sites-edition.fixtures';
import {
  TEST_DATA_PATH,
  type TableauSitesEditionTestData,
} from './tableau-sites-edition.paths';

const SITES_API_URL = `${API_BASE_URL}/sites`;

setup('seed tableau-sites-edition data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const inlineEditFlagWasEnabled = await enableFeatureFlag('siteTableInlineEdit', token);

  const siteIds: string[] = [];
  for (const payload of [
    siteEditionPayload,
    siteCompletPayload,
    siteIncompletPayload,
    siteASupprimerPayload,
  ]) {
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
    const site = (await response.json()) as { id: string };
    siteIds.push(site.id);
    const testData: TableauSitesEditionTestData = { siteIds, inlineEditFlagWasEnabled };
    fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(testData, null, 2));
  }
});
