import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { PdlDataStatus, PdlTableRow } from '@domains/pdls/models/pdls.model';
import { hasConnectedDistributor, isEclairagePublic } from '@domains/pdls/pdls.utils';
import { PdlListFacade } from '@features/pdls/pdl-list.facade';
import {
  TYPE_RATTACHEMENT_OPTIONS,
  TypeRattachementOption,
} from '@features/pdls/pdl-filters.models';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { PdlCellRepartitionComponent } from '../pdl-cell-repartition/pdl-cell-repartition.component';

@Component({
  selector: 'ipper-pdl-table',
  imports: [
    DatePipe,
    ActeeDataTableComponent,
    IconEnergyComponent,
    PdlCellRepartitionComponent,
    IconComponent,
    EmptyStateComponent,
    ButtonDirective,
    BadgeComponent,
    CheckOverflowDirective,
    TooltipDirective,
  ],
  templateUrl: './pdl-table.component.html',
  styleUrl: './pdl-table.component.less',
})
export class PdlTableComponent {
  private readonly _facade = inject(PdlListFacade);

  protected get PdlDataStatus() {
    return PdlDataStatus;
  }
  protected readonly typeEnergies = this._facade.typeEnergiesValue;
  protected readonly pdls = this._facade.filteredPdlList;
  protected readonly inventoryLength = this._facade.pdlLength;
  protected readonly pdlIsLoading = this._facade.pdlListResourceIsLoading;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly hasConnectedDistributor = hasConnectedDistributor;
  protected readonly isEclairagePublic = isEclairagePublic;
  protected readonly displayedColumns: ActeeDataTableHeaderConfiguration[] = [
    { title: "Type d'énergie" },
    {
      title: 'Identifiant PDL',
      tooltip:
        "Identifiant du point de livraison ou de la source d'énergie : numéro de compteur, identifiant de réseau (RCU/RFU) ou identifiant fournisseur pour les énergies hors réseau",
    },
    {
      title: 'Identifiant interne',
      tooltip: 'Identifiant libre pour mieux distinguer vos PDL',
    },
    { title: 'Type de rattachement' },
    { title: 'Rattachement' },
    {
      title: 'Dernière donnée',
      tooltip: 'Date de dernière donnée saisie ou télérelevée. ',
    },
  ];

  protected readonly tableData = computed(() =>
    (this.pdls() ?? []).map((pdl: PdlTableRow) => ({
      id: pdl.id,
      data: pdl,
    })),
  );

  protected typeRattachementOption(pdl: PdlTableRow): TypeRattachementOption | undefined {
    return TYPE_RATTACHEMENT_OPTIONS.find(({ value }) => value === pdl.typeRattachement);
  }

  protected onAddPdlClick() {
    this._facade.onAddPdl();
  }

  protected onUpdateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(event);
  }

  protected selectPdl(pdlId: string | number): void {
    this._facade.openPdlDetails(pdlId as string);
  }
}
