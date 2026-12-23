import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { ActeePaginatorComponent } from '@shared/components/paginator/paginator.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { DATE_TIME_FORMAT } from '@shared/tools/tools';
import { VerificationsPerimetreFacade } from '../../verifications-perimetre.facade';
import {
  VERIFICATION_COLUMNS,
  VerificationPerimetreRow,
} from '../../verifications-perimetre.model';

const DISPLAYED_COLUMNS: ActeeDataTableHeaderConfiguration[] = [
  { title: VERIFICATION_COLUMNS.date },
  { title: VERIFICATION_COLUMNS.op },
  { title: VERIFICATION_COLUMNS.statut },
  { title: VERIFICATION_COLUMNS.declarant },
  { title: VERIFICATION_COLUMNS.source },
  { title: VERIFICATION_COLUMNS.nbEnfants },
  { title: VERIFICATION_COLUMNS.action },
];

@Component({
  selector: 'ipper-verifications-perimetre-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActeeDataTableComponent,
    ActeePaginatorComponent,
    BadgeComponent,
    IconComponent,
    LinkComponent,
    TooltipDirective,
    CheckOverflowDirective,
    DatePipe,
    SirenPipe,
  ],
  templateUrl: './verifications-perimetre-table.component.html',
  styleUrl: './verifications-perimetre-table.component.less',
})
export class VerificationsPerimetreTableComponent {
  private readonly _facade = inject(VerificationsPerimetreFacade);

  protected readonly dataTable = this._facade.dataTable;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly emptyTableMessage = this._facade.emptyTableMessage;
  protected readonly total = this._facade.total;
  protected readonly pageIndex = this._facade.pageIndex;
  protected readonly pageSize = this._facade.pageSize;

  protected get DISPLAYED_COLUMNS() {
    return DISPLAYED_COLUMNS;
  }

  protected get DATE_TIME_FORMAT() {
    return DATE_TIME_FORMAT;
  }

  protected onPageChange(pageIndex: number): void {
    if (pageIndex !== this.pageIndex()) {
      this._facade.setPage(pageIndex);
    }
  }

  protected openDetail(row: VerificationPerimetreRow): void {
    this._facade.openDetail(row.id);
  }
}
