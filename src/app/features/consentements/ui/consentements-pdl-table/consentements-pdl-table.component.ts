import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PdlDataStatus, PdlTableRow } from '@domains/pdls/models/pdls.model';
import { EmptyContainerIconComponent } from '@shared/components/empty-container-icon/empty-container-icon.component';
import { PdlCellRepartitionComponent } from '@features/pdls/ui/pdl-cell-repartition/pdl-cell-repartition.component';
import { ConsentementsPdlTableFacade } from './consentements-pdl-table.facade';

@Component({
  selector: 'ipper-consentements-pdl-table',
  imports: [
    ActeeDataTableComponent,
    IconComponent,
    IconEnergyComponent,
    EmptyContainerIconComponent,
    PdlCellRepartitionComponent,
  ],
  templateUrl: './consentements-pdl-table.component.html',
  styleUrl: './consentements-pdl-table.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsentementsPdlTableComponent {
  private readonly _facade = inject(ConsentementsPdlTableFacade);

  protected readonly PdlDataStatus = PdlDataStatus;
  protected readonly pdls = this._facade.filteredPdlList;
  protected readonly inventoryLength = this._facade.pdlLength;
  protected readonly pdlIsLoading = this._facade.pdlListResourceIsLoading;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;

  protected readonly displayedColumns: ActeeDataTableHeaderConfiguration[] = [
    { title: "Type d'énergie" },
    {
      title: 'Identifiant PDL',
      tooltip:
        "Identifiant du point de livraison ou de la source d'énergie : numéro de compteur, identifiant de réseau (RCU/RFU) ou identifiant fournisseur pour les énergies hors réseau",
    },
    { title: 'Site rattaché et répartition' },
  ];

  protected readonly tableData = computed(() =>
    (this.pdls() ?? []).map((pdl: PdlTableRow) => ({
      id: pdl.id,
      data: pdl,
    })),
  );

  protected onUpdateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(event);
  }
}
