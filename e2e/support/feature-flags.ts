import { API_BASE_URL } from './api-base-url';

const FEATURE_FLAGS_API_URL = `${API_BASE_URL}/admin/feature-flags`;

async function putFeatureFlag(
  name: string,
  isEnabled: boolean,
  token: string,
): Promise<void> {
  const response = await fetch(`${FEATURE_FLAGS_API_URL}/${name}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ isEnabled }),
  });
  if (!response.ok) {
    throw new Error(
      `PUT ${FEATURE_FLAGS_API_URL}/${name} failed: ${response.status} ${await response.text()}`,
    );
  }
}

export async function enableFeatureFlag(name: string, token: string): Promise<boolean> {
  const response = await fetch(FEATURE_FLAGS_API_URL, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(
      `GET ${FEATURE_FLAGS_API_URL} failed: ${response.status} ${await response.text()}`,
    );
  }
  const { items } = (await response.json()) as {
    items: { name: string; isEnabled: boolean }[];
  };
  const wasEnabled = items.find((flag) => flag.name === name)?.isEnabled ?? false;
  await putFeatureFlag(name, true, token);
  return wasEnabled;
}

export async function restoreFeatureFlag(
  name: string,
  wasEnabled: boolean,
  token: string,
): Promise<void> {
  if (!wasEnabled) await putFeatureFlag(name, false, token);
}
