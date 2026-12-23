import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { getPdlTypeEnergieInfo } from '@domains/pdls/pdls.utils';
import { PdlCardDetailsComponent } from '../pdl-card-details/pdl-card-details.component';

@Component({
  selector: 'ipper-pdl-card',
  imports: [
    NgTemplateOutlet,
    IconEnergyComponent,
    IconComponent,
    ButtonDirective,
    PdlCardDetailsComponent,
    TooltipDirective,
    BadgeComponent,
  ],
  templateUrl: './pdl-card.component.html',
  styleUrl: './pdl-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlCardComponent {
  pdl = input.required<PointDeLivraison>();
  /** Une vue à un seul PDL affiche la carte ouverte, sans repli. */
  readonly collapsible = input(true);
  /** État initial quand la carte est repliable. */
  readonly startExpanded = input(false);

  private readonly _navigation = inject(NavigationService);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _opStore = inject(OpStore);
  private readonly _siteStore = inject(SiteStore);
  private readonly _pdlsStore = inject(PdlsStore);

  protected readonly selectedSiteId = this._siteStore.selectedSiteId;
  protected readonly canRead = computed(() =>
    this._authStore.hasPermissions(
      PERMISSION_MODULE.ENERGIES_PDL,
      PERMISSION_ACTION.READ,
      this._opStore.selectedOpId(),
    ),
  );
  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }

  protected readonly expanded = linkedSignal(() =>
    this.collapsible() ? this.startExpanded() : true,
  );
  protected readonly detailsId = computed(() => `pdl-card-details-${this.pdl().id}`);
  protected readonly toggleLabel = computed(() =>
    this.expanded() ? 'Replier le point de livraison' : 'Déplier le point de livraison',
  );

  protected readonly multiSiteLabel = computed(() => {
    const count = this.pdl().distribution.items.length;
    return `Multi-sites (${count})`;
  });

  private readonly typeEnergies = this._pdlsStore.typeEnergiesValue;

  protected readonly typeEnergieInfo = computed<TypeEnergie | undefined>(() => {
    return getPdlTypeEnergieInfo(this.pdl(), this.typeEnergies() ?? []);
  });

  protected readonly energyIconName = computed(() => {
    return this.typeEnergieInfo()?.iconName ?? 'electricty';
  });

  protected readonly multiSiteTooltip = computed(() => {
    const count = this.pdl().distribution.items.length - 1;
    const label = count > 1 ? `${count} autres sites` : `${count} autre site`;
    return `Ce PDL alimente également ${label}. Voir en détail pour la répartition complète.`;
  });

  protected onHeaderClick(): void {
    this.expanded.update((expanded) => !expanded);
  }

  protected goToPdl(pdlId: string, event: Event): void {
    event.stopPropagation();
    this._navigation.openInNewTab(['pdl', pdlId, 'identite']);
  }
}
