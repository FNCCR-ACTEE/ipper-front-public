import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { ReconfigurationBatimentFacade } from '../../reconfiguration-batiment.facade';

@Component({
  selector: 'ipper-reconfiguration-success',
  imports: [
    ButtonCardComponent,
    ButtonLinkComponent,
    IconComponent,
    InfoboxComponent,
    LinkComponent,
  ],
  templateUrl: './reconfiguration-success.component.html',
  styleUrl: './reconfiguration-success.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconfigurationSuccessComponent {
  private readonly _facade = inject(ReconfigurationBatimentFacade);

  protected readonly siteName = this._facade.siteName;
  protected readonly deletedBatimentNoms = computed(
    () => this._facade.successSummary()?.deletedBatimentNoms ?? [],
  );
  protected readonly deletedBatimentsLabel = computed(() => {
    const noms = this.deletedBatimentNoms();
    if (noms.length <= 1) return `du bâtiment ${noms[0] ?? ''}`;
    return `des bâtiments ${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`;
  });
  protected readonly impactedPdlCount = computed(
    () => this._facade.successSummary()?.impactedPdlCount ?? 0,
  );

  protected goToCreatePdl(): void {
    this._facade.goToCreatePdl();
  }

  protected goToSite(): void {
    this._facade.goToSite();
  }

  protected goToSites(): void {
    this._facade.goToSites();
  }
}
