import { inject, Injectable } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { AuthorizeUseCase } from '@domains/authentication/use-cases/authorize.usecase';
import { ConsumeMagicLinkUseCase } from '@domains/authentication/use-cases/consume-magic-link.usecase';
import { ServerConfigApiService } from '@domains/authentication/server-config.api';
import { InitiateLoginUseCase } from '@domains/authentication/use-cases/initiate-login.usecase';
import { RequestMagicLinkUseCase } from '@domains/authentication/use-cases/request-magic-link.usecase';
import { NavigationService } from '@core/navigation/navigation.service';
import { OrganismeExcluError } from '@domains/authentication/authentication.utils';

@Injectable()
export class AuthenticationFacade {
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _initiateLoginUseCase = inject(InitiateLoginUseCase);
  private readonly _authorizeUseCase = inject(AuthorizeUseCase);
  private readonly _requestMagicLinkUseCase = inject(RequestMagicLinkUseCase);
  private readonly _consumeMagicLinkUseCase = inject(ConsumeMagicLinkUseCase);
  private readonly _navigationService = inject(NavigationService);
  private readonly _serverConfig = inject(ServerConfigApiService);
  public readonly loginErrorMessage = this._authStore.errorMessage;
  public readonly canLogin = this._serverConfig.isReady;
  public readonly authProviderName = this._serverConfig.authProviderName;
  public readonly isProconnect = this._serverConfig.isProconnect;

  public login(): void {
    this._initiateLoginUseCase.execute();
  }

  public async authorize(): Promise<void> {
    try {
      const user = await this._authorizeUseCase.execute();
      this._navigationService.navigateAfterLogin(user);
    } catch (error: unknown) {
      this._navigationService.goTo(
        error instanceof OrganismeExcluError ? 'organisme-non-reconnu' : 'login',
      );
    }
  }

  public requestMagicLink(email: string): Promise<void> {
    return this._requestMagicLinkUseCase.execute(email);
  }

  public async consumeMagicLink(): Promise<void> {
    try {
      const user = await this._consumeMagicLinkUseCase.execute();
      this._navigationService.navigateAfterLogin(user);
    } catch {
      this._navigationService.goTo('login');
    }
  }

  public openProconnectWebsite(): void {
    window.open('https://www.proconnect.gouv.fr/', '_blank');
  }
}
