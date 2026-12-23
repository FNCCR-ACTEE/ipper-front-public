import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-site-not-located-card',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './site-not-located-card.component.html',
  styleUrl: './site-not-located-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteNotLocatedCardComponent {
  private readonly _facade = inject(IdentiteSiteFacade);
  locate(): void {
    this._facade.goToLocateSite();
  }
}
