import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject } from '@angular/core';
import { DashboardCtasFacade } from '@features/dashboard/ui/dashboard-ctas/dashboard-ctas.facade';
import { CardComponent } from '@shared/components/card/card.component';

@Component({
  selector: 'ipper-dashboard-ctas',
  templateUrl: './dashboard-ctas.component.html',
  styleUrls: ['./dashboard-ctas.component.less'],
  imports: [CardComponent, ButtonComponent, IconComponent],
})
export class DashboardCtasComponent {
  private readonly _facade = inject(DashboardCtasFacade);

  protected goToSiteCreation(): void {
    this._facade.goToSiteCreation();
  }

  protected goToPdlCreation(): void {
    this._facade.goToPdlCreation();
  }
}
