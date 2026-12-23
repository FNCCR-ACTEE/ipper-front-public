import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';
import { LinkComponent } from '@shared/components/link/link.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';

@Component({
  selector: 'ipper-identity-provider-login',
  templateUrl: './identity-provider-login.component.html',
  styleUrl: './identity-provider-login.component.less',
  imports: [ButtonDirective, LinkComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IdentityProviderLoginComponent {
  private readonly _facade = inject(AuthenticationFacade);
  protected readonly loginErrorMessage = this._facade.loginErrorMessage;
  protected readonly canLogin = this._facade.canLogin;
  protected readonly isProconnect = this._facade.isProconnect;
  protected readonly loginLabel = computed(() => {
    const name = this._facade.authProviderName();
    return name ? `Se connecter avec ${name}` : 'Se connecter';
  });
  protected readonly cguProviderName = computed(() =>
    this.isProconnect()
      ? 'FranceConnect Pro'
      : this._facade.authProviderName() || 'votre fournisseur d’identité',
  );

  public login(): void {
    this._facade.login();
  }

  public openProconnectWebsite(): void {
    this._facade.openProconnectWebsite();
  }
}
