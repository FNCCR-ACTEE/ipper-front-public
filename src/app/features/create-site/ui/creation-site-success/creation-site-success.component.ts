import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CreateSiteFacade } from '../../create-site.facade';

@Component({
  selector: 'ipper-creation-site-success',
  imports: [ButtonCardComponent, IconComponent, ButtonLinkComponent],
  templateUrl: './creation-site-success.component.html',
  styleUrl: './creation-site-success.component.less',
})
export class CreationSiteSuccessComponent {
  private _router = inject(Router);
  private _facade = inject(CreateSiteFacade);

  protected readonly op = this._facade.op;
  protected readonly siteName = this._facade.siteName;

  openCreatePdl(): void {
    this._router.navigate(['app', this.op()?.id, 'creation-pdl'], {
      queryParams: {
        selectedSiteId: this._facade.siteId(),
      },
    });
  }

  goToSites(): void {
    const selectedOp = this.op()?.id;
    if (selectedOp !== null && selectedOp !== undefined) {
      this._router.navigate(['app', selectedOp, 'sites']);
    }
  }
}
