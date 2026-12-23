/**
 * Runtime configuration, loaded from /app-config.json before the Angular
 * bootstrap. In a deployed container the nginx entrypoint generates the file
 * from environment variables; a missing/unreachable file falls back to the
 * safe "off" defaults.
 */

export const RUNTIME_CONFIG_URL = '/app-config.json';

export interface RuntimeSentryConfig {
  enabled: boolean;
  /** Project DSN; Sentry stays off without one, even when `enabled`. */
  dsn?: string;
  environment: string;
  tracesSampleRate: number;
  replaysSessionSampleRate: number;
  sendDefaultPii: boolean;
}

export interface RuntimeConfig {
  sentry: RuntimeSentryConfig;
  gtmId?: string;
  tarteaucitronUrl?: string;
  magicLinkEnabled?: boolean;
  /** Zendesk widget key; the widget stays off without one. */
  zendeskKey?: string;
}

const DEFAULT_CONFIG: RuntimeConfig = {
  sentry: {
    enabled: false,
    environment: 'local',
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1,
    sendDefaultPii: true,
  },
};

let currentConfig: RuntimeConfig = structuredClone(DEFAULT_CONFIG);

export function runtimeConfig(): RuntimeConfig {
  return currentConfig;
}

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  try {
    const response = await fetch(RUNTIME_CONFIG_URL, { cache: 'no-store' });
    if (response.ok) {
      const loaded = (await response.json()) as Partial<RuntimeConfig>;
      currentConfig = {
        ...DEFAULT_CONFIG,
        ...loaded,
        sentry: { ...DEFAULT_CONFIG.sentry, ...loaded.sentry },
      };
    }
  } catch {
    currentConfig = structuredClone(DEFAULT_CONFIG);
  }
  return currentConfig;
}

// vitest runs with isolate:false — reset in afterEach or mutations leak across specs.
export function setRuntimeConfigForTesting(config: Partial<RuntimeConfig>): void {
  currentConfig = {
    ...DEFAULT_CONFIG,
    ...config,
    sentry: { ...DEFAULT_CONFIG.sentry, ...config.sentry },
  };
}

export function resetRuntimeConfig(): void {
  currentConfig = structuredClone(DEFAULT_CONFIG);
}
