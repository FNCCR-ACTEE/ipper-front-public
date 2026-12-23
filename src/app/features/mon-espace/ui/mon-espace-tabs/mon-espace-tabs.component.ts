import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TabComponent } from '@shared/components/tabs/tab.component';
import { TabsBarComponent } from '@shared/components/tabs/tabs-bar.component';
import { MonEspaceFacade } from '../../mon-espace.facade';
import { MON_ESPACE_TABS, MonEspaceTab } from '../../mon-espace.model';

@Component({
  selector: 'ipper-mon-espace-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabsBarComponent, TabComponent, IconComponent],
  templateUrl: './mon-espace-tabs.component.html',
  styleUrl: './mon-espace-tabs.component.less',
})
export class MonEspaceTabsComponent {
  private readonly _facade = inject(MonEspaceFacade);

  protected readonly isProfilActive = computed(
    () => this._facade.activeTab() === MON_ESPACE_TABS.PROFIL,
  );

  protected get tabs(): typeof MON_ESPACE_TABS {
    return MON_ESPACE_TABS;
  }

  protected goTo(tab: MonEspaceTab): void {
    this._facade.goTo(tab);
  }
}
