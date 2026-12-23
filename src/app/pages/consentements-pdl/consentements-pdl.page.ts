import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ConsentementsPdlTableComponent } from '@features/consentements/ui/consentements-pdl-table/consentements-pdl-table.component';
import { ConsentementsPdlTableFacade } from '@features/consentements/ui/consentements-pdl-table/consentements-pdl-table.facade';
import { ConsentementsPdlTableStore } from '@features/consentements/ui/consentements-pdl-table/consentements-pdl-table.store';
import { ConsentementsPdlEmptyStateComponent } from '@features/consentements/ui/consentements-pdl-empty-state/consentements-pdl-empty-state.component';

@Component({
  selector: 'ipper-consentements-pdl-page',
  imports: [
    BadgeComponent,
    ConsentementsPdlTableComponent,
    ConsentementsPdlEmptyStateComponent,
  ],
  providers: [ConsentementsPdlTableStore, ConsentementsPdlTableFacade],
  templateUrl: './consentements-pdl.page.html',
  styleUrl: './consentements-pdl.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsentementsPdlPage {
  private readonly _facade = inject(ConsentementsPdlTableFacade);

  protected readonly pdlCount = this._facade.pdlLength;
  protected readonly pdlIsLoading = this._facade.pdlListResourceIsLoading;
}
