import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { NgPlural, NgPluralCase } from '@angular/common';
import { NavigationService } from '@core/navigation/navigation.service';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { getSiteDistributionPercentage, isWaterMeter } from '@domains/pdls/pdls.utils';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { getUnitLabel } from '@shared/tools/units.utils';

@Component({
  selector: 'ipper-pdl-card-details',
  imports: [
    NgPlural,
    NgPluralCase,
    IconComponent,
    BadgeComponent,
    TooltipDirective,
    CheckOverflowDirective,
  ],
  templateUrl: './pdl-card-details.component.html',
  styleUrl: './pdl-card-details.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlCardDetailsComponent {
  private readonly _navigation = inject(NavigationService);
  public readonly pdl = input.required<PointDeLivraison>();
  public readonly selectedSiteId = input.required<string | undefined>();
  public readonly typeEnergieInfo = input<TypeEnergie>();

  protected readonly isWaterMeter = computed(() => isWaterMeter(this.typeEnergieInfo()));

  protected readonly distributionLength = computed(() => {
    const selectedSiteId = this.selectedSiteId();
    if (selectedSiteId) {
      return this.pdl().distribution.items.length;
    }
    return 1;
  });

  protected readonly distribution = computed(() => {
    const selectedSiteId = this.selectedSiteId();
    if (selectedSiteId) {
      const distributionOfSite = this.pdl().distribution.items.find(
        (distribution) => distribution.siteId === this.selectedSiteId(),
      );
      if (distributionOfSite) {
        return distributionOfSite.batiments.filter(
          (distribution) => distribution.percentage,
        );
      }
    }
    return [];
  });

  protected readonly sitePercentage = computed(() => {
    const siteId = this.selectedSiteId();
    if (!siteId) {
      return 100;
    }
    const distribution = this.pdl().distribution.items.find(
      (item) => item.siteId === siteId,
    );
    if (!distribution) {
      return 100;
    }
    return getSiteDistributionPercentage(distribution);
  });

  protected readonly unitLabel = computed(() => {
    const unit = this.pdl().unit;
    const match = this.typeEnergieInfo()?.units.find((option) => option.value === unit);
    return match?.label ?? getUnitLabel(unit);
  });

  protected goToDetail(pdlId: string): void {
    this._navigation.openInNewTab(['pdl', pdlId, 'identite']);
  }
}
