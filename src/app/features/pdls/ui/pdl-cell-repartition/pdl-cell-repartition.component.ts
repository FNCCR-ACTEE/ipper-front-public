import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SiteDistribution } from '@domains/pdls/models/pdls.model';
import {
  formatPdlSitesRepartitionTooltip,
  getPdlDistributionTotalPercentage,
  PDL_RATTACHEMENT_MISSING_LABEL,
} from '@domains/pdls/pdls.utils';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';

@Component({
  selector: 'ipper-pdl-cell-repartition',
  imports: [BadgeComponent, IconComponent, TooltipDirective, CheckOverflowDirective],
  templateUrl: './pdl-cell-repartition.component.html',
  styleUrl: './pdl-cell-repartition.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlCellRepartitionComponent {
  public readonly sites = input.required<SiteDistribution[]>();

  protected readonly missingLabel = PDL_RATTACHEMENT_MISSING_LABEL;
  protected readonly isMultiSite = computed(() => this.sites().length > 1);
  protected readonly singleSite = computed(() => this.sites()[0]);
  protected readonly totalPercentage = computed(() =>
    getPdlDistributionTotalPercentage(this.sites()),
  );
  protected readonly sitesTooltip = computed(() =>
    formatPdlSitesRepartitionTooltip(this.sites()),
  );
  protected readonly percentageAriaLabel = computed(
    () => `Pourcentage d'affectation: ${this.totalPercentage()}%`,
  );
}
