import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { DemandeAccesDetailFacade } from '@features/demande-acces-detail/demande-acces-detail.facade';
import { DemandeAccesDetailStore } from '@features/demande-acces-detail/demande-acces-detail.store';
import { DemandeAccesDetailComponent } from '@features/demande-acces-detail/ui/demande-acces-detail/demande-acces-detail.component';

@Component({
  selector: 'ipper-admin-demande-acces-detail-page',
  imports: [DemandeAccesDetailComponent],
  providers: [DemandeAccesDetailStore, DemandeAccesDetailFacade],
  template: `<ipper-demande-acces-detail />`,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDemandeAccesDetailPage {
  readonly userId = input.required<string>();

  private readonly _facade = inject(DemandeAccesDetailFacade);

  constructor() {
    effect(() => {
      this._facade.setUserId(this.userId());
    });
  }
}
