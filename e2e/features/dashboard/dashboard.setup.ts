import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { siteFixtures, buildPdlFixture } from './dashboard.fixtures';
import { TEST_DATA_PATH, type DashboardTestData } from './dashboard.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const SITES_API_URL = `${API_BASE_URL}/sites`;
const PDL_API_URL = `${API_BASE_URL}/pdls`;

async function createSite(payload: object, token: string): Promise<{ id: string; batiments: { id: string }[] }> {
  const response = await fetch(SITES_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`POST ${SITES_API_URL} failed: ${response.status} ${await response.text()}`);
  }

  return response.json() as Promise<{ id: string; batiments: { id: string }[] }>;
}

async function createPdl(payload: object, token: string): Promise<string> {
  const response = await fetch(PDL_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`POST ${PDL_API_URL} failed: ${response.status} ${await response.text()}`);
  }

  const data = (await response.json()) as { id: string };
  return data.id;
}

setup('seed dashboard data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const siteIds: string[] = [];
  const pdlIds: string[] = [];

  for (let i = 0; i < siteFixtures.length; i++) {
    const siteData = await createSite(siteFixtures[i], token);
    siteIds.push(siteData.id);

    const batimentId = siteData.batiments[0].id;
    const pdlPayload = buildPdlFixture(siteData.id, batimentId, i + 1);
    const pdlId = await createPdl(pdlPayload, token);
    pdlIds.push(pdlId);
  }

  const testData: DashboardTestData = { siteIds, pdlIds };
  fs.writeFileSync(TEST_DATA_PATH, JSON.stringify(testData, null, 2));
});
