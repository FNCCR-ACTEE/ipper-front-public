import { booleanAttribute, Component, input } from '@angular/core';
import { PERMISSION_MODULE } from '@domains/authentication/authentication.models';

@Component({
  selector: 'ipper-identite-header',
  templateUrl: './identite-header.component.html',
  styleUrl: './identite-header.component.less',
})
export class IdentiteHeaderComponent {
  public isSite = input<boolean, boolean | string>(false, {
    transform: booleanAttribute,
  });
  public subtitle = input<string>();
  public title = input<string | undefined | null>();
  protected readonly permissionModules = PERMISSION_MODULE;
}
