import { Component } from '@angular/core';
import { runtimeConfig } from '@core/config/runtime-config';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';
import { MagicLinkLoginComponent } from '@features/authentication/ui/magic-link-login/magic-link-login.component';
import { IdentityProviderLoginComponent } from '@features/authentication/ui/identity-provider-login/identity-provider-login.component';

@Component({
  selector: 'ipper-login',
  imports: [IdentityProviderLoginComponent, MagicLinkLoginComponent],
  providers: [AuthenticationFacade],
  templateUrl: './login.page.html',
  styleUrl: './login.page.less',
})
export class LoginPage {
  protected readonly magicLinkEnabled = runtimeConfig().magicLinkEnabled ?? false;
}
