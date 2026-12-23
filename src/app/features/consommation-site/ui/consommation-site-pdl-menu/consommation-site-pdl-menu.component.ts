import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { DropoverItemComponent } from '@shared/components/dropovers/dropover-item/dropover-item.component';
import { DropoverComponent } from '@shared/components/dropovers/dropover/dropover.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CommonPopoverComponent } from '@shared/components/popover/common-popover.component';
import { ConsommationSiteFacade } from '../../consommation-site.facade';
import { ConsommationSiteTab } from '../../consommation-site.utils';

@Component({
  selector: 'ipper-consommation-site-pdl-menu',
  imports: [
    A11yModule,
    DropoverComponent,
    DropoverItemComponent,
    IconComponent,
    IconEnergyComponent,
  ],
  templateUrl: './consommation-site-pdl-menu.component.html',
  styleUrl: './consommation-site-pdl-menu.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationSitePdlMenuComponent extends CommonPopoverComponent<{
  tab: ConsommationSiteTab;
}> {
  private readonly _facade = inject(ConsommationSiteFacade);

  protected readonly tab = computed(() => this.data()?.tab ?? null);
  private readonly _isMenuForActiveTab = computed(
    () => this.tab()?.id === this._facade.activeTab()?.id,
  );
  protected readonly selectedPdlId = computed(() =>
    this._isMenuForActiveTab() ? this._facade.selectedPdlId() : null,
  );
  protected readonly isOverview = computed(
    () => this._isMenuForActiveTab() && this._facade.isOverview(),
  );

  protected selectOverview(): void {
    this.emit(null);
  }

  protected selectPdl(pdlId: string): void {
    this.emit(pdlId);
  }
}
