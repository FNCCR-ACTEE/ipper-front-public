import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { VerificationPerimetreDetailFacade } from '@features/verification-perimetre-detail/verification-perimetre-detail.facade';
import { VerificationPerimetreDetailStore } from '@features/verification-perimetre-detail/verification-perimetre-detail.store';
import { VerificationPerimetreDetailComponent } from '@features/verification-perimetre-detail/ui/verification-perimetre-detail/verification-perimetre-detail.component';

@Component({
  selector: 'ipper-admin-verification-perimetre-detail-page',
  imports: [VerificationPerimetreDetailComponent],
  providers: [VerificationPerimetreDetailStore, VerificationPerimetreDetailFacade],
  template: `<ipper-verification-perimetre-detail />`,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminVerificationPerimetreDetailPage {
  readonly declarationId = input.required<string>();

  private readonly _facade = inject(VerificationPerimetreDetailFacade);

  constructor() {
    effect(() => {
      this._facade.setDeclarationId(this.declarationId());
    });
  }
}
