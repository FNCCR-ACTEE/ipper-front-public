import { Component } from '@angular/core';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';
import { AuthorizeComponent } from '@features/authentication/ui/authorize/authorize.component';

@Component({
  selector: 'ipper-authorize-page',
  templateUrl: './authorize.page.html',
  imports: [AuthorizeComponent],
  providers: [AuthenticationFacade],
})
export class AuthorizePage {}
