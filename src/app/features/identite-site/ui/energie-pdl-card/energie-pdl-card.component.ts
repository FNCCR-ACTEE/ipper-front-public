import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import {
  getSitePdlAllocation,
  getSitePdlAllocationText,
} from '@features/identite-site/identite-site-energies.utils';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

@Component({
  selector: 'ipper-energie-pdl-card',
  imports: [
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    IconEnergyComponent,
    TooltipDirective,
  ],
  templateUrl: './energie-pdl-card.component.html',
  styleUrl: './energie-pdl-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnergiePdlCardComponent {
  private readonly _facade = inject(IdentiteSiteFacade);

  readonly pdl = input.required<PointDeLivraison>();
  readonly energyIconName = input.required<IconEnergyName>();

  protected readonly expanded = signal(false);
  protected readonly canReadPdl = this._facade.canReadPdl;

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }

  protected readonly isMultiSite = computed(
    () => this.pdl().distribution.items.length > 1,
  );

  protected readonly multiSiteCount = computed(
    () => this.pdl().distribution.items.length,
  );

  protected readonly multiSiteTooltip = computed(() => {
    const count = this.pdl().distribution.items.length - 1;
    const label = count > 1 ? `${count} autres sites` : `${count} autre site`;
    return `Ce PDL alimente également ${label}.`;
  });

  protected readonly allocation = computed(() =>
    getSitePdlAllocation(this.pdl(), this._facade.selectedSite()?.id),
  );

  protected readonly allocationCopy = computed(() =>
    getSitePdlAllocationText(this.allocation()),
  );

  protected onHeaderClick(): void {
    this.toggleExpanded();
  }

  protected toggleExpanded(): void {
    this.expanded.update((expanded) => !expanded);
  }

  protected goToPdl(event: Event): void {
    event.stopPropagation();
    this._facade.goToPdl(this.pdl().id);
  }
}
