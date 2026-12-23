import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

import { IdentiteBatimentFacade } from '@features/identite-batiment/identite-batiment.facade';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { BatimentHpeIconComponent } from '@shared/components/batiment-hpe-icon/batiment-hpe-icon.component';

@Component({
  selector: 'ipper-batiment-hpe-card',
  imports: [
    IconComponent,
    TooltipDirective,
    BadgeComponent,
    DatePipe,
    DetailsCardComponent,
    BatimentHpeIconComponent,
    LinkComponent,
  ],
  templateUrl: './batiment-hpe-card.component.html',
  styleUrl: './batiment-hpe-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BatimentHpeCardComponent {
  private readonly _hpeFacade = inject(IdentiteBatimentFacade);

  readonly editDisabled = input(false);

  protected readonly hpeData = this._hpeFacade.hpeDataBatimentSelected;
  protected readonly NiveauHpe = NiveauHpe;

  protected readonly hpeEnCoursData = this._hpeFacade.hpeEnCoursData;
  protected readonly hpeAtteintData = this._hpeFacade.hpeAtteintData;

  public openHpeModal(): void {
    this._hpeFacade.openHpeModal();
  }
}
