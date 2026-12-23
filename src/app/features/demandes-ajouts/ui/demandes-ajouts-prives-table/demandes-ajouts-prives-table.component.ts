import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { DemandesAjoutsPrivesFacade } from '../../demandes-ajouts-prives.facade';
import {
  DEMANDE_AJOUT_COLUMNS,
  DemandeAjoutOpStatut,
  DemandeStatutOption,
  demandeStatutOption,
} from '../../demandes-ajouts.model';

const DISPLAYED_COLUMNS: ActeeDataTableHeaderConfiguration[] = [
  { title: DEMANDE_AJOUT_COLUMNS.date },
  { title: DEMANDE_AJOUT_COLUMNS.name },
  { title: DEMANDE_AJOUT_COLUMNS.statut },
  { title: DEMANDE_AJOUT_COLUMNS.roles },
  { title: DEMANDE_AJOUT_COLUMNS.collectiviteRattachement },
  { title: DEMANDE_AJOUT_COLUMNS.email },
  { title: DEMANDE_AJOUT_COLUMNS.action },
];

@Component({
  selector: 'ipper-demandes-ajouts-prives-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActeeDataTableComponent,
    BadgeComponent,
    IconComponent,
    LinkComponent,
    TooltipDirective,
    CheckOverflowDirective,
    DatePipe,
  ],
  templateUrl: './demandes-ajouts-prives-table.component.html',
  styleUrl: './demandes-ajouts-prives-table.component.less',
})
export class DemandesAjoutsPrivesTableComponent {
  private readonly _facade = inject(DemandesAjoutsPrivesFacade);

  protected readonly dataTable = this._facade.dataTable;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;

  protected get statutEnAttente(): DemandeAjoutOpStatut {
    return DemandeAjoutOpStatut.EN_ATTENTE;
  }

  protected get displayedColumns(): ActeeDataTableHeaderConfiguration[] {
    return DISPLAYED_COLUMNS;
  }

  protected statutOption(statut: DemandeAjoutOpStatut): DemandeStatutOption {
    return demandeStatutOption(statut);
  }

  protected onVerify(userId: string): void {
    this._facade.openDetail(userId);
  }

  protected onUpdateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(event);
  }
}
