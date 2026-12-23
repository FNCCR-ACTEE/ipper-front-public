import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { DeclarationsPerimetreFacade } from '../declarations-perimetre.facade';
import { DeclarationsPerimetreTabsComponent } from './declarations-perimetre-tabs/declarations-perimetre-tabs.component';

@Component({
  selector: 'ipper-declarations-perimetre',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DeclarationsPerimetreFacade],
  imports: [PageHeaderComponent, DeclarationsPerimetreTabsComponent, RouterOutlet],
  templateUrl: './declarations-perimetre.component.html',
  styleUrl: './declarations-perimetre.component.less',
})
export class DeclarationsPerimetreComponent {
  private readonly _facade = inject(DeclarationsPerimetreFacade);

  protected readonly aVerifierCount = this._facade.aVerifierCount;
}
