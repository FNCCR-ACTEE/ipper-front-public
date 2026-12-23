import { test as teardown } from '@playwright/test';
import * as fs from 'fs';
import { readLocalStorageConfig } from '../../support/auth.setup';
import { TEST_CREATED_IDS_PATH } from './eclairage-public.paths';
import { API_BASE_URL } from '../../support/api-base-url';

const API_URL = `${API_BASE_URL}/consommations-eclairage-public`;

async function deleteConsommation(id: string, token: string): Promise<void> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`DELETE ${API_URL}/${id} failed: ${response.status} ${await response.text()}`);
  }
}

teardown('delete eclairage public data', async () => {
  const config = readLocalStorageConfig();
  const token = config?.['app_token'];
  if (!token) throw new Error('app_token introuvable dans localStorage.config.json');

  if (!fs.existsSync(TEST_CREATED_IDS_PATH)) return;

  const ids = JSON.parse(fs.readFileSync(TEST_CREATED_IDS_PATH, 'utf-8')) as string[];

  for (const id of ids) {
    await deleteConsommation(id, token);
  }

  fs.unlinkSync(TEST_CREATED_IDS_PATH);
});
