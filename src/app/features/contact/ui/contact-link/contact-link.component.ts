import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TrackEventDirective } from '@core/analytics/track-event.directive';
import { ContactFacade } from '../../contact.facade';

@Component({
  selector: 'ipper-contact-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonLinkComponent, IconComponent, TrackEventDirective],
  templateUrl: './contact-link.component.html',
  styleUrl: './contact-link.component.less',
})
export class ContactLinkComponent {
  private readonly _contactFacade = inject(ContactFacade);
  public readonly minimized = input<boolean>(false);
  private readonly _supportFormUrl = this._contactFacade.getSupportFormUrl();

  openContactForm(): void {
    window.open(this._supportFormUrl, '_blank');
  }
}
