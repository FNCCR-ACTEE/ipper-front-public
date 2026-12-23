import { inject, Injectable } from '@angular/core';
import { TokenService } from '@domains/authentication/token.service';

/**
 * Opens the API documentations in a new tab.
 *
 * /api/docs pre-fills its Authorize dialog from localStorage: the token is
 * refreshed first so the pre-filled value is not about to expire.
 * /api/partner/docs is the partner API (authenticated by API key), no token.
 */
@Injectable({ providedIn: 'root' })
export class SwaggerAccessService {
  private readonly _tokenService = inject(TokenService);

  public readonly docsUrl = '/api/docs';
  public readonly partnerDocsUrl = '/api/partner/docs';

  public async openApiDocs(): Promise<void> {
    await this.ensureFreshToken();
    window.open(this.docsUrl, '_blank');
  }

  public openPartnerApiDocs(): void {
    window.open(this.partnerDocsUrl, '_blank');
  }

  protected async ensureFreshToken(): Promise<string | null> {
    if (this._tokenService.isTokenExpired()) {
      return this._tokenService.refreshAccessToken();
    }
    return this._tokenService.getToken();
  }
}
