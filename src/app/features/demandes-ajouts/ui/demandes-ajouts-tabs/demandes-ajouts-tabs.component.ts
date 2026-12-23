import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TabComponent } from '@shared/components/tabs/tab.component';
import { TabsBarComponent } from '@shared/components/tabs/tabs-bar.component';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DemandesAjoutsFacade } from '../../demandes-ajouts.facade';
import { DEMANDES_AJOUTS_TABS, DemandesAjoutsTab } from '../../demandes-ajouts.model';

@Component({
  selector: 'ipper-demandes-ajouts-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabsBarComponent, TabComponent, IconComponent],
  templateUrl: './demandes-ajouts-tabs.component.html',
  styleUrl: './demandes-ajouts-tabs.component.less',
})
export class DemandesAjoutsTabsComponent {
  private readonly _facade = inject(DemandesAjoutsFacade);

  protected readonly isPrivesActive = computed(
    () => this._facade.activeTab() === DEMANDES_AJOUTS_TABS.PRIVES,
  );
  protected readonly privesLabel = computed(() =>
    withPendingCount('Accès comptes privés', this._facade.pendingCountByType().private),
  );
  protected readonly publicsLabel = computed(() =>
    withPendingCount(
      'Organismes publics inconnus',
      this._facade.pendingCountByType().public,
    ),
  );

  protected get tabs() {
    return DEMANDES_AJOUTS_TABS;
  }

  protected goTo(tab: DemandesAjoutsTab): void {
    this._facade.goTo(tab);
  }
}

function withPendingCount(label: string, pendingCount: number | null): string {
  return pendingCount === null ? label : `${label} (${pendingCount})`;
}
