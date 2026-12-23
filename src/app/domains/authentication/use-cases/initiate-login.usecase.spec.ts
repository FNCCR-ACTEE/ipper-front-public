import { TestBed } from '@angular/core/testing';
import { InitiateLoginUseCase } from './initiate-login.usecase';
import { ServerConfig, ServerConfigApiService } from '../server-config.api';

const CONFIG: ServerConfig = {
  authProviderName: 'Keycloak',
  authorizationUrl: 'https://idp.example/realms/ipper/protocol/openid-connect/auth',
  clientId: 'test-client-id',
  scope: 'openid email profile',
  mcpUrl: null,
  mcpConnectorName: null,
};

describe('InitiateLoginUseCase', () => {
  let useCase: InitiateLoginUseCase;
  let config: ServerConfig | undefined;

  beforeEach(() => {
    config = CONFIG;

    TestBed.configureTestingModule({
      providers: [
        InitiateLoginUseCase,
        {
          provide: ServerConfigApiService,
          useValue: {
            configResource: { hasValue: () => config !== undefined, value: () => config },
          },
        },
      ],
    });

    useCase = TestBed.inject(InitiateLoginUseCase);
  });

  afterEach(() => {
    localStorage.removeItem('nonce');
    localStorage.removeItem('state');
  });

  it('should store nonce and state in localStorage', () => {
    // GIVEN a loaded configuration
    vi.spyOn(window, 'open');

    // WHEN the login starts
    useCase.execute();

    // THEN both values are kept for the callback
    expect(localStorage.getItem('nonce')).not.toBeNull();
    expect(localStorage.getItem('state')).not.toBeNull();
  });

  it('should generate a valid authorization URL with required parameters', () => {
    // GIVEN a loaded configuration
    const openSpy = vi.spyOn(window, 'open');

    // WHEN the login starts
    useCase.execute();

    // THEN the browser is sent to the authorization URL of the configuration
    const url = new URL(vi.mocked(openSpy).mock.calls[0][0] as string);
    expect(url.origin).toBe('https://idp.example');
    expect(url.searchParams.get('nonce')).toBe(localStorage.getItem('nonce'));
    expect(url.searchParams.get('state')).toBe(localStorage.getItem('state'));
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe('openid email profile');
    expect(url.searchParams.get('client_id')).toBe('test-client-id');
    expect(url.searchParams.get('redirect_uri')).toBe(`${location.origin}/authorize`);
    expect(openSpy).toHaveBeenCalledTimes(1);
  });

  it('should ask the ProConnect scopes when the backend does not send any', () => {
    // GIVEN a backend older than the front, without scope
    config = { ...CONFIG, scope: undefined };
    const openSpy = vi.spyOn(window, 'open');

    // WHEN the login starts
    useCase.execute();

    // THEN the scopes asked are the ProConnect ones
    const url = new URL(vi.mocked(openSpy).mock.calls[0][0] as string);
    expect(url.searchParams.get('scope')).toBe(
      'openid given_name usual_name email uid siret',
    );
  });

  it('should not open anything while the configuration is not loaded', () => {
    // GIVEN a configuration still loading
    config = undefined;
    const openSpy = vi.spyOn(window, 'open');

    // WHEN the login starts
    // THEN it fails before redirecting
    expect(() => useCase.execute()).toThrow();
    expect(openSpy).not.toHaveBeenCalled();
  });
});
