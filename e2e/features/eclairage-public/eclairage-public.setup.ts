import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { eclairagePublicFixtures } from '../eclairage-public/eclairage-public.fixtures';
import { ConsommationAnnuelleValue } from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { TEST_CREATED_IDS_PATH } from './eclairage-public.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const API_URL = `${API_BASE_URL}/consommations-eclairage-public`;

async function addConsommation(
  payload: ConsommationAnnuelleValue,
  token: string,
): Promise<string> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`POST ${API_URL} failed: ${response.status} ${await response.text()}`);
  }

  const data = (await response.json()) as { id: string };
  return data.id;
}

setup('seed eclairage public data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  const ids: string[] = [];

  for (const fixture of eclairagePublicFixtures) {
    const id = await addConsommation(fixture, token);
    ids.push(id);
  }

  fs.writeFileSync(TEST_CREATED_IDS_PATH, JSON.stringify(ids, null, 2));
});
