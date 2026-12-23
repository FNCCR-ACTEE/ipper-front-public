import { test as teardown } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { API_BASE_URL } from '../../support/api-base-url';
import { restoreFeatureFlag } from '../../support/feature-flags';
import {
  TEST_DATA_PATH,
  type TableauSitesEditionTestData,
} from './tableau-sites-edition.paths';

const SITES_API_URL = `${API_BASE_URL}/sites`;

teardown('cleanup tableau-sites-edition data', async () => {
  if (!fs.existsSync(TEST_DATA_PATH)) return;

  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const { siteIds, inlineEditFlagWasEnabled } = JSON.parse(
    fs.readFileSync(TEST_DATA_PATH, 'utf-8'),
  ) as TableauSitesEditionTestData;

  for (const siteId of siteIds) {
    const response = await fetch(`${SITES_API_URL}/${siteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok && response.status !== 404) {
      throw new Error(
        `DELETE ${SITES_API_URL}/${siteId} failed: ${response.status} ${await response.text()}`,
      );
    }
  }

  await restoreFeatureFlag('siteTableInlineEdit', inlineEditFlagWasEnabled, token);

  fs.unlinkSync(TEST_DATA_PATH);
});
