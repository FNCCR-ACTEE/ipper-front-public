import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';

@Component({
  selector: 'ipper-rattachement-eclairage-pdl',
  imports: [
    BadgeComponent,
    ButtonLinkComponent,
    DetailsCardComponent,
    IconComponent,
    InfoboxComponent,
    LinkComponent,
    NgOptimizedImage,
  ],
  templateUrl: './rattachement-eclairage-pdl.component.html',
  styleUrl: './rattachement-eclairage-pdl.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RattachementEclairagePdlComponent {
  private readonly _facade = inject(PdlDetailsFacade);

  protected readonly armoireName = this._facade.armoireName;
  protected readonly armoireAdresse = this._facade.armoireAdresse;
  protected readonly canEditRattachement = this._facade.canEditRattachement;

  protected editRattachement(): void {
    this._facade.editRattachement();
  }

  protected goToEclairagePublic(): void {
    this._facade.goToEclairagePublic();
  }
}
