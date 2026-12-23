import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { isActive, Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { runtimeConfig } from '@core/config/runtime-config';

const ZENDESK_SERVICE_KEY = 'zendesk';
const ZENDESK_SCRIPT_ID = 'ze-snippet';
const ZENDESK_SNIPPET_URL = 'https://static.zdassets.com/ekr/snippet.js';
const ZENDESK_LOCALE = 'fr';

interface TarteaucitronService {
  key: string;
  type: string;
  name: string;
  uri: string;
  needConsent: boolean;
  cookies: string[];
  js: () => void;
  fallback: () => void;
}

interface Tarteaucitron {
  services?: Record<string, TarteaucitronService>;
  job?: string[];
}

type ZendeskWindow = Window & {
  tarteaucitron?: Tarteaucitron;
  zE?: (...args: unknown[]) => void;
};

@Injectable({ providedIn: 'root' })
export class ZendeskService {
  private readonly _window = inject(DOCUMENT).defaultView as ZendeskWindow | null;
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _router = inject(Router);

  private readonly _onAppPage = isActive('/app', this._router, {
    paths: 'subset',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  });

  private readonly _zendeskKey = runtimeConfig().zendeskKey;
  private readonly _enabled = !!this._zendeskKey && !!this._window;
  private readonly _consentGranted = signal(false);
  private readonly _scriptLoaded = signal(false);
  private readonly _isOpen = signal(false);
  private readonly _unreadMessages = signal(0);

  private _scriptInjected = false;
  private _openOnceLoaded = false;

  public readonly widgetVisible = computed(
    () =>
      this._enabled &&
      this._authStore.isAuthenticated() &&
      this._consentGranted() &&
      this._onAppPage(),
  );

  public readonly isOpen = this._isOpen.asReadonly();
  public readonly unreadMessages = this._unreadMessages.asReadonly();

  constructor() {
    if (!this._enabled) {
      return;
    }

    this._registerConsentService(this._window as ZendeskWindow);

    effect(() => {
      if (this.widgetVisible()) {
        this._injectSnippet();
      } else {
        this._teardownWidget();
      }
    });
  }

  public toggle(): void {
    if (this._isOpen() || this._openOnceLoaded) {
      this.close();
    } else {
      this.open();
    }
  }

  public open(): void {
    if (!this.widgetVisible()) {
      return;
    }

    if (!this._scriptLoaded()) {
      this._openOnceLoaded = true;
      return;
    }

    this._callZendesk('messenger:set', 'zIndex', 9000);
    this._callZendesk('messenger', 'show');
    this._callZendesk('messenger', 'open');
  }

  public close(): void {
    this._openOnceLoaded = false;
    this._callZendesk('messenger', 'close');
  }

  private _registerConsentService(window: ZendeskWindow): void {
    if (window.tarteaucitron) {
      this._pushConsentService(window.tarteaucitron);
      return;
    }

    window.addEventListener(
      'tac.root_available',
      () => {
        if (window.tarteaucitron) {
          this._pushConsentService(window.tarteaucitron);
        }
      },
      { once: true },
    );
  }

  private _pushConsentService(tarteaucitron: Tarteaucitron): void {
    tarteaucitron.services = tarteaucitron.services ?? {};
    tarteaucitron.job = tarteaucitron.job ?? [];

    if (tarteaucitron.services[ZENDESK_SERVICE_KEY]) {
      return;
    }

    tarteaucitron.services[ZENDESK_SERVICE_KEY] = {
      key: ZENDESK_SERVICE_KEY,
      type: 'support',
      name: 'Zendesk (assistance)',
      uri: 'https://www.zendesk.fr/company/agreements-and-terms/cookie-policy/',
      needConsent: true,
      cookies: ['__zlcmid', '__zlcstore', 'ZD-suid', 'ZD-buid', 'ZD-store'],
      js: () => this._consentGranted.set(true),
      fallback: () => this._consentGranted.set(false),
    };

    tarteaucitron.job.push(ZENDESK_SERVICE_KEY);
  }

  private _injectSnippet(): void {
    const document = this._window?.document;
    if (!document || this._scriptInjected || document.getElementById(ZENDESK_SCRIPT_ID)) {
      return;
    }

    const script = document.createElement('script');
    script.id = ZENDESK_SCRIPT_ID;
    script.async = true;
    script.src = `${ZENDESK_SNIPPET_URL}?key=${this._zendeskKey}`;
    script.addEventListener('load', () => this._onScriptLoaded(), { once: true });
    document.head.appendChild(script);

    this._scriptInjected = true;
  }

  private _onScriptLoaded(): void {
    this._scriptLoaded.set(true);

    this._callZendesk('messenger', 'hide');
    this._callZendesk('messenger:set', 'locale', ZENDESK_LOCALE);

    this._callZendesk('messenger:on', 'open', () => {
      this._isOpen.set(true);
      this._unreadMessages.set(0);
    });

    this._callZendesk('messenger:on', 'close', () => {
      this._isOpen.set(false);
      this._callZendesk('messenger', 'hide');
    });

    this._callZendesk('messenger:on', 'unreadMessages', (count: number) =>
      this._unreadMessages.set(count),
    );

    if (this._openOnceLoaded) {
      this._openOnceLoaded = false;
      this.open();
    }
  }

  private _teardownWidget(): void {
    this._openOnceLoaded = false;
    this._isOpen.set(false);
    this._unreadMessages.set(0);

    if (this._scriptInjected) {
      this._callZendesk('messenger', 'close');
      this._callZendesk('messenger', 'hide');
    }
  }

  private _callZendesk(...args: unknown[]): void {
    this._window?.zE?.(...args);
  }
}
