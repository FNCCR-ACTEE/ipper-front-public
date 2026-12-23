import { signal, WritableSignal } from '@angular/core';
import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  resetRuntimeConfig,
  setRuntimeConfigForTesting,
} from '@core/config/runtime-config';
import { ZendeskService } from './zendesk.service';

interface TarteaucitronStub {
  services: Record<string, { js: () => void; fallback: () => void }>;
  job: string[];
}

const ZENDESK_KEY = 'zendesk-test-key';

describe('ZendeskService', () => {
  let isAuthenticated: WritableSignal<boolean>;
  let tarteaucitron: TarteaucitronStub;
  async function navigate(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    TestBed.tick();
  }

  async function setup(url = '/app/1/sites'): Promise<ZendeskService> {
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthenticationStore, useValue: { isAuthenticated } },
        provideRouter([{ path: '**', children: [] }]),
      ],
    });
    const service = TestBed.inject(ZendeskService);
    await navigate(url);
    return service;
  }

  /** Simulates the user allowing the Zendesk service in the cookie panel. */
  function grantConsent(): void {
    tarteaucitron.services['zendesk'].js();
    TestBed.tick();
  }

  function zendeskScript(): HTMLElement | null {
    return document.getElementById('ze-snippet');
  }

  /** Simulates the async load of the zendesk snippet. */
  function loadScript(): void {
    zendeskScript()?.dispatchEvent(new Event('load'));
    TestBed.tick();
  }

  /** Retrieves the callback registered for a given `messenger:on` event. */
  function messengerHandler(event: string): (...args: unknown[]) => void {
    const zE = (window as unknown as { zE: Mock }).zE;
    const call = zE.mock.calls.find(
      ([namespace, name]) => namespace === 'messenger:on' && name === event,
    );

    return call?.[2] as (...args: unknown[]) => void;
  }

  function stubZendeskApi(): Mock {
    const zE = vi.fn();
    (window as unknown as { zE: unknown }).zE = zE;

    return zE;
  }

  beforeEach(() => {
    setRuntimeConfigForTesting({ zendeskKey: ZENDESK_KEY });
    isAuthenticated = signal(false);
    tarteaucitron = { services: {}, job: [] };
    (window as unknown as { tarteaucitron: TarteaucitronStub }).tarteaucitron =
      tarteaucitron;
  });

  afterEach(() => {
    resetRuntimeConfig();
    zendeskScript()?.remove();
    delete (window as unknown as { tarteaucitron?: TarteaucitronStub }).tarteaucitron;
    delete (window as unknown as { zE?: unknown }).zE;
  });

  it('should stay off without a Zendesk key', async () => {
    setRuntimeConfigForTesting({});
    const service = await setup();

    isAuthenticated.set(true);
    TestBed.tick();

    expect(tarteaucitron.job).toEqual([]);
    expect(service.widgetVisible()).toBe(false);
  });

  it('should register zendesk as a tarteaucitron service', async () => {
    await setup();

    expect(tarteaucitron.job).toEqual(['zendesk']);
    expect(tarteaucitron.services['zendesk']).toBeDefined();
  });

  it('should not load the script while the user is not authenticated', async () => {
    await setup();

    grantConsent();

    expect(zendeskScript()).toBeNull();
  });

  it('should not load the script without cookie consent', async () => {
    await setup();

    isAuthenticated.set(true);
    TestBed.tick();

    expect(zendeskScript()).toBeNull();
  });

  it('should load the script once authenticated and consent is granted', async () => {
    await setup();

    isAuthenticated.set(true);
    grantConsent();

    expect(zendeskScript()?.getAttribute('src')).toBe(
      `https://static.zdassets.com/ekr/snippet.js?key=${ZENDESK_KEY}`,
    );
  });

  it('should hide the widget when the user logs out', async () => {
    const zE = stubZendeskApi();
    await setup();
    isAuthenticated.set(true);
    grantConsent();

    isAuthenticated.set(false);
    TestBed.tick();

    expect(zE).toHaveBeenCalledWith('messenger', 'hide');
  });

  it('should hide the widget when consent is withdrawn', async () => {
    const zE = stubZendeskApi();
    await setup();
    isAuthenticated.set(true);
    grantConsent();

    tarteaucitron.services['zendesk'].fallback();
    TestBed.tick();

    expect(zE).toHaveBeenCalledWith('messenger', 'hide');
  });

  it('should keep the native launcher hidden once the snippet is loaded', async () => {
    const zE = stubZendeskApi();
    await setup();
    isAuthenticated.set(true);
    grantConsent();

    loadScript();

    expect(zE).toHaveBeenCalledWith('messenger', 'hide');
    expect(zE).toHaveBeenCalledWith('messenger:set', 'locale', 'fr');
  });

  it('should show and open the messenger when the custom button is clicked', async () => {
    const zE = stubZendeskApi();
    const service = await setup();
    isAuthenticated.set(true);
    grantConsent();
    loadScript();
    zE.mockClear();

    service.toggle();

    expect(zE).toHaveBeenCalledWith('messenger', 'show');
    expect(zE).toHaveBeenCalledWith('messenger', 'open');
  });

  it('should open the messenger once the snippet is loaded when clicked too early', async () => {
    const zE = stubZendeskApi();
    const service = await setup();
    isAuthenticated.set(true);
    grantConsent();

    service.toggle();

    expect(zE).not.toHaveBeenCalledWith('messenger', 'open');

    loadScript();

    expect(zE).toHaveBeenCalledWith('messenger', 'open');
  });

  it('should close the messenger on a second click', async () => {
    const zE = stubZendeskApi();
    const service = await setup();
    isAuthenticated.set(true);
    grantConsent();
    loadScript();
    service.toggle();
    messengerHandler('open')();
    TestBed.tick();
    zE.mockClear();

    service.toggle();

    expect(zE).toHaveBeenCalledWith('messenger', 'close');
  });

  it('should hide the messenger again when the user closes the conversation', async () => {
    const zE = stubZendeskApi();
    const service = await setup();
    isAuthenticated.set(true);
    grantConsent();
    loadScript();
    service.toggle();
    const closeHandler = messengerHandler('close');
    zE.mockClear();

    closeHandler();
    TestBed.tick();

    expect(service.isOpen()).toBe(false);
    expect(zE).toHaveBeenCalledWith('messenger', 'hide');
  });

  it('should expose the unread messages count', async () => {
    stubZendeskApi();
    const service = await setup();
    isAuthenticated.set(true);
    grantConsent();
    loadScript();

    messengerHandler('unreadMessages')(3);
    TestBed.tick();

    expect(service.unreadMessages()).toBe(3);
  });

  it('should only display the custom button once authenticated and consent is granted', async () => {
    const service = await setup();

    expect(service.widgetVisible()).toBe(false);

    isAuthenticated.set(true);
    grantConsent();

    expect(service.widgetVisible()).toBe(true);

    isAuthenticated.set(false);
    TestBed.tick();

    expect(service.widgetVisible()).toBe(false);
  });

  it('should only display the custom button on urls starting with /app/', async () => {
    const service = await setup('/login');
    isAuthenticated.set(true);
    grantConsent();

    expect(service.widgetVisible()).toBe(false);

    await navigate('/app/1/sites');
    expect(service.widgetVisible()).toBe(true);

    await navigate('/admin/users');
    expect(service.widgetVisible()).toBe(false);
  });
});
