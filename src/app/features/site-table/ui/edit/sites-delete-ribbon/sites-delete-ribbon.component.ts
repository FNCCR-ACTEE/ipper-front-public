import { NgPlural, NgPluralCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { SITE_BATCH_DELETE_MAX } from '@domains/sites/sites.models';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';

export const TOO_MANY_SITES_TOOLTIP = `Vous ne pouvez pas supprimer plus de ${SITE_BATCH_DELETE_MAX} sites à la fois`;

@Component({
  selector: 'ipper-sites-delete-ribbon',
  imports: [ButtonDirective, IconComponent, NgPlural, NgPluralCase, TooltipDirective],
  templateUrl: './sites-delete-ribbon.component.html',
  styleUrl: './sites-delete-ribbon.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SitesDeleteRibbonComponent {
  private readonly _editFacade = inject(SiteTableEditFacade);

  protected readonly selectedSitesCount = this._editFacade.selectedSitesCount;
  protected readonly tooManySelectedSites = this._editFacade.tooManySelectedSites;
  protected readonly tooManySitesTooltip = TOO_MANY_SITES_TOOLTIP;

  protected deleteSelectedSites(): void {
    void this._editFacade.deleteSelectedSites();
  }
}
