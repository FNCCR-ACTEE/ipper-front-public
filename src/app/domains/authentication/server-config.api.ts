import { httpResource } from '@angular/common/http';
import { computed, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';

export interface ServerConfig {
  // Both are absent from a backend deployed before this front
  authProviderName?: string;
  scope?: string;
  authorizationUrl: string;
  clientId: string;
  // Both are null when the OAuth connection of the assistants is disabled
  mcpUrl: string | null;
  mcpConnectorName: string | null;
}

const PROCONNECT_PROVIDER_NAME = 'proconnect';

/** Fetched once per session, on first injection: the backend is the source of truth. */
@Injectable({ providedIn: 'root' })
export class ServerConfigApiService {
  public readonly configResource = httpResource<ServerConfig>(() =>
    ApiBaseService.buildApiUrl('config'),
  );

  // Reading value() of a failed resource throws: every read goes through this guard
  private readonly _config = computed(() =>
    this.configResource.hasValue() ? this.configResource.value() : undefined,
  );

  public readonly isLoading = this.configResource.isLoading;
  public readonly isReady = computed(() => this._config() !== undefined);
  public readonly authProviderName = computed(
    () => this._config()?.authProviderName?.trim() ?? '',
  );
  public readonly isProconnect = computed(
    () => this.authProviderName().toLowerCase() === PROCONNECT_PROVIDER_NAME,
  );
  public readonly mcpUrl = computed(() => this._config()?.mcpUrl ?? null);
  public readonly mcpConnectorName = computed(
    () => this._config()?.mcpConnectorName ?? null,
  );
}
