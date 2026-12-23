import { inject, Injectable } from '@angular/core';
import { ServerConfigApiService } from '../server-config.api';

const NONCE_KEY = 'nonce';
const STATE_KEY = 'state';
const RESPONSE_TYPE = 'code';
const DEFAULT_SCOPE = 'openid given_name usual_name email uid siret';

@Injectable({ providedIn: 'root' })
export class InitiateLoginUseCase {
  private readonly _serverConfig = inject(ServerConfigApiService);

  execute(): void {
    if (!this._serverConfig.configResource.hasValue()) {
      throw new Error('Identity provider configuration not loaded yet');
    }
    const config = this._serverConfig.configResource.value();

    const nonce = self.crypto.randomUUID();
    const state = self.crypto.randomUUID();
    localStorage.setItem(NONCE_KEY, nonce);
    localStorage.setItem(STATE_KEY, state);

    const url = new URL(config.authorizationUrl);
    url.searchParams.set('client_id', config.clientId);
    url.searchParams.set('redirect_uri', `${location.origin}/authorize`);
    url.searchParams.set('scope', config.scope ?? DEFAULT_SCOPE);
    url.searchParams.set('response_type', RESPONSE_TYPE);
    url.searchParams.set('nonce', nonce);
    url.searchParams.set('state', state);

    window.open(url.toString(), '_self');
  }
}
