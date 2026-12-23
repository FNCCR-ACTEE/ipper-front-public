import { DecimalPipe } from '@angular/common';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject, input } from '@angular/core';
import { ConsommationEclairagePublic } from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';

@Component({
  selector: 'ipper-eclairage-public-consommation',
  imports: [IconComponent, DecimalPipe, BadgeComponent, IconEnergyComponent],
  templateUrl: './eclairage-public-consommation.component.html',
  styleUrl: './eclairage-public-consommation.component.less',
})
export class EclairagePublicConsommationComponent {
  public readonly consommation = input<ConsommationEclairagePublic | null>();

  private readonly facade = inject(EclairagePublicFacade);

  protected hasConsoValue(): boolean {
    return this.facade.hasValue(this.consommation() ?? undefined);
  }
}
