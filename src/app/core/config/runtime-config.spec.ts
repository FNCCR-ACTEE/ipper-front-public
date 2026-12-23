import {
  loadRuntimeConfig,
  resetRuntimeConfig,
  runtimeConfig,
  RUNTIME_CONFIG_URL,
} from './runtime-config';

describe('runtime-config', () => {
  afterEach(() => {
    resetRuntimeConfig();
    vi.restoreAllMocks();
  });

  it('should expose safe defaults before any load', () => {
    const config = runtimeConfig();

    expect(config.sentry.enabled).toBe(false);
    expect(config.sentry.dsn).toBeUndefined();
    expect(config.zendeskKey).toBeUndefined();
    expect(config.gtmId).toBeUndefined();
    expect(config.tarteaucitronUrl).toBeUndefined();
  });

  it('should hydrate the singleton from the fetched file', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          sentry: {
            enabled: true,
            environment: 'develop',
            dsn: 'https://key@sentry.example.org/1',
          },
          gtmId: 'GTM-TEST',
          zendeskKey: 'zendesk-key',
        }),
      ),
    );

    const config = await loadRuntimeConfig();

    expect(vi.mocked(window.fetch)).toHaveBeenCalledWith(RUNTIME_CONFIG_URL, {
      cache: 'no-store',
    });
    expect(config.sentry.enabled).toBe(true);
    expect(config.sentry.environment).toBe('develop');
    expect(config.sentry.dsn).toBe('https://key@sentry.example.org/1');
    expect(config.sentry.replaysSessionSampleRate).toBe(0.1);
    expect(config.gtmId).toBe('GTM-TEST');
    expect(config.zendeskKey).toBe('zendesk-key');
    expect(runtimeConfig()).toEqual(config);
  });

  it('should keep the defaults when the file is missing', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(
      new Response('not found', { status: 404 }),
    );

    const config = await loadRuntimeConfig();

    expect(config.sentry.enabled).toBe(false);
    expect(config.sentry.environment).toBe('local');
  });

  it('should keep the defaults when the fetch throws', async () => {
    vi.spyOn(window, 'fetch').mockRejectedValue(new TypeError('network down'));

    const config = await loadRuntimeConfig();

    expect(config.sentry.enabled).toBe(false);
  });
});
