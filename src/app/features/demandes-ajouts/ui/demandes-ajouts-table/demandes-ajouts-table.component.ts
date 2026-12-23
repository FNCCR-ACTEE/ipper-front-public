import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { DemandesAjoutsPublicsFacade } from '../../demandes-ajouts-publics.facade';
import {
  DEMANDE_AJOUT_COLUMNS,
  DemandeAjoutOpRow,
  DemandeAjoutOpStatut,
  DemandeStatutOption,
} from '../../demandes-ajouts.model';

@Component({
  selector: 'ipper-demandes-ajouts-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActeeDataTableComponent,
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    TooltipDirective,
    CheckOverflowDirective,
    DatePipe,
    SirenPipe,
  ],
  templateUrl: './demandes-ajouts-table.component.html',
  styleUrl: './demandes-ajouts-table.component.less',
})
export class DemandesAjoutsTableComponent {
  private readonly _facade = inject(DemandesAjoutsPublicsFacade);

  protected readonly dataTable = this._facade.dataTable;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;
  protected readonly statutOptions = this._facade.statutOptions;
  protected readonly statutEnAttente = DemandeAjoutOpStatut.EN_ATTENTE;

  protected readonly displayedColumns: ActeeDataTableHeaderConfiguration[] = [
    { title: DEMANDE_AJOUT_COLUMNS.date },
    { title: DEMANDE_AJOUT_COLUMNS.name },
    { title: DEMANDE_AJOUT_COLUMNS.statut },
    { title: DEMANDE_AJOUT_COLUMNS.collectivite },
    { title: DEMANDE_AJOUT_COLUMNS.siren },
    { title: DEMANDE_AJOUT_COLUMNS.email },
    { title: DEMANDE_AJOUT_COLUMNS.action },
  ];

  protected onUpdateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(event);
  }

  protected acceptDemande(row: DemandeAjoutOpRow): void {
    void this._facade.acceptDemande(row);
  }

  protected refuseDemande(row: DemandeAjoutOpRow): void {
    void this._facade.refuseDemande(row);
  }

  protected statutOption(statut: DemandeAjoutOpStatut): DemandeStatutOption {
    return (
      this.statutOptions().find((option) => option.value === statut) ??
      this.statutOptions()[0]
    );
  }
}
