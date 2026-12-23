import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { SurfacePipe } from '@shared/pipes/surface.pipe';
import { UsagePipe } from '@shared/pipes/usage.pipe';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import type { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { AdresseDisplay } from '@domains/adresses/adresses.models';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { Batiment, NIVEAU_HPE_LABELS, NiveauHpe } from '@domains/batiment/batiment.model';
import { Usage, UsagesUtils } from '@shared/tools/usages.utils';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { BatimentHpeIconComponent } from '@shared/components/batiment-hpe-icon/batiment-hpe-icon.component';

@Component({
  selector: 'ipper-batiment-card',
  imports: [
    SurfacePipe,
    UsagePipe,
    IconComponent,
    BatimentHpeIconComponent,
    CheckOverflowDirective,
    TooltipDirective,
    BadgeComponent,
    IconComponent,
    IconEnergyComponent,
  ],
  templateUrl: './batiment-card.component.html',
  styleUrl: './batiment-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BatimentCardComponent {
  batiment = input.required<Batiment>();
  index = input.required<number>();

  protected readonly niveauHpe = computed<NiveauHpe>(
    () => this.batiment().hpe?.niveauHpe || NiveauHpe.NonRenseigne,
  );

  protected readonly adresse = computed((): AdresseDisplay | null => {
    const resolue = AdressesUtils.resolveAdresse(this.batiment());
    const texte = AdressesUtils.formatAdresseResolue(resolue);
    if (!resolue || !texte) return null;
    return { texte, source: resolue.source };
  });

  private _facade = inject(IdentiteSiteFacade);

  protected maxItemsToShow = this._facade.maxItemsToShow;

  protected energiesLabel(
    batiment: Batiment,
  ): { name: string; iconName: IconEnergyName }[] {
    return this._facade.energiesLabel(batiment);
  }

  protected remainingEnergiesTooltip(batiment: Batiment): string {
    return this._facade.remainingEnergiesTooltip(batiment);
  }

  protected goToBatiment(batimentId: string): void {
    this._facade.showBatiment(batimentId);
  }

  protected getNiveauHpeTooltip(niveau: NiveauHpe): string {
    const label = NIVEAU_HPE_LABELS[niveau];
    return `${this.batiment().nom} (${label})`;
  }

  protected getSurfaceTooltip(surface: string | null): string {
    return `Surface plancher : ${surface}`;
  }

  protected getUsageIcon(usage: Usage): IconName {
    return UsagesUtils.getUsageIcon(usage);
  }
}
