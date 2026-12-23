import { inject, Injectable } from '@angular/core';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { CreatePdlStore } from '@features/create-pdl/create-pdl.store';

@Injectable()
export class CreatePdlRepartitionFacade {
  private readonly _createPdlStore = inject(CreatePdlStore);
  private readonly _formService = inject(PdlSignalFormService);

  public goToSiteSelection(): void {
    this._createPdlStore.setCurrentStep(3);
  }

  public switchRepartitionType(type: 'site' | 'batiment'): void {
    this._formService.switchRepartitionType(type);
    if (type === 'site') {
      this._formService.prefillSingleSiteDistribution();
    }
  }
}
