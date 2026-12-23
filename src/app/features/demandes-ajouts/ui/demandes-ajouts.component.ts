import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { DemandesAjoutsFacade } from '../demandes-ajouts.facade';
import { DemandesAjoutsTabsComponent } from './demandes-ajouts-tabs/demandes-ajouts-tabs.component';

@Component({
  selector: 'ipper-demandes-ajouts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DemandesAjoutsFacade],
  imports: [PageHeaderComponent, DemandesAjoutsTabsComponent, RouterOutlet],
  templateUrl: './demandes-ajouts.component.html',
  styleUrl: './demandes-ajouts.component.less',
})
export class DemandesAjoutsComponent {
  private readonly _facade = inject(DemandesAjoutsFacade);

  protected readonly pendingTotal = this._facade.pendingTotal;
}
