import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApiBaseService } from '@core/services/api-base.service';
import { ServerConfig, ServerConfigApiService } from './server-config.api';

const MOCK_CONFIG: ServerConfig = {
  authProviderName: 'ProConnect',
  authorizationUrl: 'https://proconnect.example/api/v2/authorize',
  clientId: 'test-client-id',
  scope: 'openid email',
  mcpUrl: 'https://dev.ipper.fr/api/mcp',
  mcpConnectorName: 'ipper-develop-oauth',
};

describe('ServerConfigApiService', () => {
  let service: ServerConfigApiService;
  let httpTesting: HttpTestingController;
  const configUrl = ApiBaseService.buildApiUrl('config');
  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ServerConfigApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should fetch the configuration once, from the public endpoint', async () => {
    // GIVEN the service has just been injected
    expect(service.isReady()).toBe(false);

    // WHEN the resource loads
    TestBed.tick();
    const request = httpTesting.expectOne(configUrl);
    expect(request.request.method).toBe('GET');
    request.flush(MOCK_CONFIG);
    await whenStable();

    // THEN the configuration is available, with no second call
    expect(service.isReady()).toBe(true);
    expect(service.isLoading()).toBe(false);
    expect(service.configResource.value()).toEqual(MOCK_CONFIG);
    expect(service.mcpUrl()).toBe('https://dev.ipper.fr/api/mcp');
    expect(service.mcpConnectorName()).toBe('ipper-develop-oauth');
    httpTesting.expectNone(configUrl);
  });

  it('should expose null connector values while loading and when the connection is disabled', async () => {
    // GIVEN a resource still loading
    expect(service.mcpUrl()).toBeNull();
    expect(service.mcpConnectorName()).toBeNull();

    // WHEN the backend has the OAuth connection disabled
    TestBed.tick();
    httpTesting
      .expectOne(configUrl)
      .flush({ ...MOCK_CONFIG, mcpUrl: null, mcpConnectorName: null });
    await whenStable();

    // THEN the connector stays unavailable
    expect(service.isReady()).toBe(true);
    expect(service.mcpUrl()).toBeNull();
    expect(service.mcpConnectorName()).toBeNull();
  });

  describe('identity provider', () => {
    async function loadProvider(authProviderName: string): Promise<void> {
      TestBed.tick();
      httpTesting.expectOne(configUrl).flush({ ...MOCK_CONFIG, authProviderName });
      await whenStable();
    }

    it('should expose no provider while loading', () => {
      // GIVEN a resource still loading
      // THEN no provider is exposed
      expect(service.authProviderName()).toBe('');
      expect(service.isProconnect()).toBe(false);
      TestBed.tick();
      httpTesting.expectOne(configUrl);
    });

    it.each(['ProConnect', 'proconnect', '  PROCONNECT  '])(
      'should recognise ProConnect from the name "%s"',
      async (name) => {
        // WHEN the backend names ProConnect, whatever the case or spacing
        await loadProvider(name);

        // THEN the provider is ProConnect
        expect(service.isProconnect()).toBe(true);
        expect(service.authProviderName()).toBe(name.trim());
      },
    );

    it('should expose no provider when the backend does not send its name', async () => {
      // GIVEN a backend older than the front, without provider name
      TestBed.tick();
      httpTesting
        .expectOne(configUrl)
        .flush({ ...MOCK_CONFIG, authProviderName: undefined });
      await whenStable();

      // THEN no provider is exposed and nothing throws
      expect(service.authProviderName()).toBe('');
      expect(service.isProconnect()).toBe(false);
    });

    it('should expose the name of another provider', async () => {
      // WHEN the backend names another provider
      await loadProvider('Keycloak');

      // THEN it is not ProConnect and its name is shown as is
      expect(service.isProconnect()).toBe(false);
      expect(service.authProviderName()).toBe('Keycloak');
    });
  });

  it('should stay not ready after a failed fetch', async () => {
    // GIVEN a backend that fails
    TestBed.tick();
    httpTesting
      .expectOne(configUrl)
      .flush('boom', { status: 500, statusText: 'Internal Server Error' });
    await whenStable();

    // THEN nothing is exposed and the login stays unavailable
    expect(service.isReady()).toBe(false);
    expect(service.configResource.error()).toBeTruthy();
    expect(service.mcpUrl()).toBeNull();
  });
});
