import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ContactFacade } from '../../contact.facade';

@Component({
  selector: 'ipper-contact-secondary-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, ButtonLinkComponent],
  templateUrl: './contact-secondary-link.component.html',
  styleUrl: './contact-secondary-link.component.less',
})
export class ContactSecondaryLinkComponent {
  private readonly _contactFacade = inject(ContactFacade);
  public readonly minimized = input<boolean>(false);
  readonly mailToSupportLink = this._contactFacade.createMailToSupportLink();
}
