import { inject, Injectable } from '@angular/core';
import { AuthenticationApiService } from '../authentication.api';

@Injectable({ providedIn: 'root' })
export class RequestMagicLinkUseCase {
  private readonly _api = inject(AuthenticationApiService);

  async execute(email: string): Promise<void> {
    await this._api.requestMagicLink(email);
  }
}
