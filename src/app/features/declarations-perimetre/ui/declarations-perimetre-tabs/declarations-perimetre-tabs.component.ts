import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TabComponent } from '@shared/components/tabs/tab.component';
import { TabsBarComponent } from '@shared/components/tabs/tabs-bar.component';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DeclarationsPerimetreFacade } from '../../declarations-perimetre.facade';
import {
  DECLARATIONS_PERIMETRE_TABS,
  DeclarationsPerimetreTab,
} from '../../declarations-perimetre.model';

@Component({
  selector: 'ipper-declarations-perimetre-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabsBarComponent, TabComponent, IconComponent],
  templateUrl: './declarations-perimetre-tabs.component.html',
  styleUrl: './declarations-perimetre-tabs.component.less',
})
export class DeclarationsPerimetreTabsComponent {
  private readonly _facade = inject(DeclarationsPerimetreFacade);

  protected readonly isVerificationsActive = computed(
    () => this._facade.activeTab() === DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS,
  );
  protected readonly canWriteAdministration = this._facade.canWriteAdministration;
  protected readonly verificationsLabel = computed(
    () => `Vérifications (${this._facade.aVerifierCount()})`,
  );

  protected get tabs() {
    return DECLARATIONS_PERIMETRE_TABS;
  }

  protected goTo(tab: DeclarationsPerimetreTab): void {
    this._facade.goTo(tab);
  }
}
